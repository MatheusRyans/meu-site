"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, ChromaticAberration } from "@react-three/postprocessing";
import * as THREE from "three";
import { GLYPHS } from "@/lib/motion";
import { FACE, coverCrop, toBox, type Crop } from "./face";

/**
 * Retrato em código: a foto é amostrada numa grade e cada célula vira uma
 * letra (A–Z/0–9) colorida pelo brilho daquele ponto, em violeta → lavanda,
 * com algumas letras "vivas" que trocam e piscam em lima.
 *
 * - Lente: as letras sob o mouse acendem e embaralham.
 * - Scanner: uma faixa lima varre o rosto em loop.
 * - Onda (scroll): nasce no nariz, troca as letras pela foto real e deixa um
 *   anel lima brilhante na borda (o bloom do pós-processamento faz o glow).
 *
 * Tudo roda na GPU: uma única nuvem de pontos com um atlas de letras.
 */

export type PortraitControls = {
  /** 0 → 1: letras surgindo. */
  intro: number;
  /** 0 → 1: onda revelando a foto. */
  wave: number;
  /** 0 → 1: liga o scanner facial. */
  scan: number;
};

const ATLAS_COLS = 6; // 36 glifos em 6×6

function buildAtlas(fontFamily: string) {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * ATLAS_COLS;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${size * 0.78}px ${fontFamily}`;
  [...GLYPHS].forEach((ch, i) => {
    const x = (i % ATLAS_COLS) * size + size / 2;
    const y = Math.floor(i / ATLAS_COLS) * size + size / 2 + 2;
    ctx.fillText(ch, x, y);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  return tex;
}

type Grid = {
  positions: Float32Array;
  lum: Float32Array;
  seed: Float32Array;
  live: Float32Array;
  cell: number;
  crop: Crop;
};

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/** Amostra a foto numa grade e devolve só as células com luz suficiente. */
function buildGrid(img: HTMLImageElement, W: number, H: number, focus: [number, number]): Grid {
  const cell = W >= 600 ? 8.5 : 6.5;
  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);
  const crop = coverCrop(img.naturalWidth, img.naturalHeight, W, H, focus[0], focus[1]);

  const probe = document.createElement("canvas");
  probe.width = cols;
  probe.height = rows;
  const pc = probe.getContext("2d", { willReadFrequently: true })!;
  pc.imageSmoothingQuality = "high";
  pc.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, cols, rows);
  const data = pc.getImageData(0, 0, cols, rows).data;

  const lums = new Float32Array(cols * rows);
  for (let i = 0; i < lums.length; i++) {
    lums[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  const sorted = Array.from(lums).sort((a, b) => a - b);
  const top = Math.max(8, sorted[Math.floor(sorted.length * 0.985)]);

  const rand = rng(7);
  const pos: number[] = [];
  const lum: number[] = [];
  const seed: number[] = [];
  const live: number[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const l = lums[y * cols + x] / top;
      if (l < 0.13) continue; // fundo escuro fica vazio
      pos.push(x * cell + cell / 2 - W / 2, -(y * cell + cell / 2 - H / 2), 0);
      lum.push(Math.min(1, l));
      seed.push(rand());
      live.push(rand() < 0.08 ? 1 : 0);
    }
  }
  return {
    positions: new Float32Array(pos),
    lum: new Float32Array(lum),
    seed: new Float32Array(seed),
    live: new Float32Array(live),
    cell,
    crop,
  };
}

const glyphVertex = /* glsl */ `
  attribute float aLum;
  attribute float aSeed;
  attribute float aLive;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uCell;
  uniform vec2 uMouse;
  uniform float uLens;
  uniform float uIntro;
  uniform float uWave;
  uniform vec2 uOrigin;
  uniform float uScan;
  uniform vec2 uScanRange;
  uniform vec2 uSize;
  uniform float uFadeLeft;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlyph;

  vec3 ramp(float t) {
    vec3 deep = vec3(0.16, 0.07, 0.40);
    vec3 roxo = vec3(0.48, 0.18, 0.97);
    vec3 lav  = vec3(0.71, 0.61, 1.0);
    vec3 hi   = vec3(0.95, 0.93, 1.0);
    if (t < 0.35) return mix(deep, roxo, t / 0.35);
    if (t < 0.75) return mix(roxo, lav, (t - 0.35) / 0.4);
    return mix(lav, hi, (t - 0.75) / 0.25);
  }

  void main() {
    vec2 p = position.xy;

    // Lente do mouse
    float lens = uLens * (1.0 - smoothstep(0.0, 120.0, distance(p, uMouse)));

    // Onda: dentro do raio a letra some (a foto aparece); na borda, anel lima.
    float dw = distance(p, uOrigin);
    float inside = uWave > 0.0 ? 1.0 - smoothstep(uWave - 24.0, uWave, dw) : 0.0;
    float ring = uWave > 0.0 ? clamp(1.0 - abs(dw - uWave) / 46.0, 0.0, 1.0) : 0.0;

    // Scanner: faixa horizontal varrendo o rosto
    float scanY = mix(uScanRange.x, uScanRange.y, fract(uTime * 0.22));
    float band = uScan * (1.0 - smoothstep(0.0, 16.0, abs(p.y - scanY)));

    // Glifo: estático, ou trocando quando vivo / sob efeito
    float speed = 7.0 + aSeed * 9.0;
    float isActive = max(aLive, step(0.05, lens + ring + band));
    float base = floor(aSeed * 36.0);
    float moving = floor(mod(aSeed * 36.0 + uTime * speed, 36.0));
    vGlyph = mix(base, moving, isActive);

    // Pulso lima ocasional nas letras vivas
    float pulse = aLive * pow(max(0.0, sin(uTime * 1.3 + aSeed * 40.0)), 24.0);

    vec3 lima = vec3(0.78, 1.0, 0.18);
    vec3 c = ramp(aLum);
    c = mix(c, vec3(1.0), lens * 0.55);
    c = mix(c, lima, clamp(pulse + band * 0.85 + ring, 0.0, 1.0));
    vColor = c;

    // Surgimento escalonado
    float appear = smoothstep(aSeed * 0.75, aSeed * 0.75 + 0.25, uIntro);

    // Esmaece na borda esquerda (desktop) e na base, como a foto
    vec2 uv = (p + uSize * 0.5) / uSize;
    float edge = mix(1.0, smoothstep(0.0, 0.28, uv.x), uFadeLeft) * smoothstep(0.0, 0.16, uv.y);

    float a = (0.28 + 0.72 * aLum) + lens * 0.4 + pulse * 0.6 + band * 0.6;
    vAlpha = appear * edge * max(a * (1.0 - inside), ring * 1.2);

    gl_PointSize = uCell * uPixelRatio * (1.0 + lens * 0.2 + ring * 0.25);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const glyphFragment = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlyph;

  void main() {
    float col = mod(vGlyph, ${ATLAS_COLS}.0);
    float row = floor(vGlyph / ${ATLAS_COLS}.0);
    vec2 uv = vec2((col + gl_PointCoord.x) / ${ATLAS_COLS}.0, 1.0 - (row + gl_PointCoord.y) / ${ATLAS_COLS}.0);
    float glyph = texture2D(uAtlas, uv).r;
    if (glyph * vAlpha < 0.01) discard;
    gl_FragColor = vec4(vColor, glyph * vAlpha);
  }
`;

const photoVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const photoFragment = /* glsl */ `
  uniform sampler2D uPhoto;
  uniform vec2 uRepeat;
  uniform vec2 uOffset;
  uniform vec2 uSize;
  uniform vec2 uOrigin;
  uniform float uWave;
  uniform float uFadeLeft;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * uSize - uSize * 0.5;
    float dw = distance(p, uOrigin);
    float reveal = uWave > 0.0 ? 1.0 - smoothstep(uWave - 60.0, uWave, dw) : 0.0;
    vec3 photo = texture2D(uPhoto, vUv * uRepeat + uOffset).rgb;
    float edge = mix(1.0, smoothstep(0.0, 0.3, vUv.x), uFadeLeft) * smoothstep(0.0, 0.22, vUv.y);
    // Fundo da cena (tinta) por baixo, foto por cima conforme a onda passa.
    vec3 bg = vec3(13.0, 11.0, 20.0) / 255.0;
    gl_FragColor = vec4(mix(bg, photo, reveal * edge), 1.0);
  }
`;

type SceneProps = {
  img: HTMLImageElement;
  fontFamily: string;
  focus: [number, number];
  controls: React.RefObject<PortraitControls>;
  onLayout: (crop: Crop, W: number, H: number) => void;
};

function PortraitScene({ img, fontFamily, focus, controls, onLayout }: SceneProps) {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const W = size.width;
  const H = size.height;

  const grid = useMemo(() => buildGrid(img, W, H, focus), [img, W, H, focus]);
  const atlas = useMemo(() => buildAtlas(fontFamily), [fontFamily]);
  const photoTex = useMemo(() => {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  }, [img]);

  useEffect(() => onLayout(grid.crop, W, H), [grid, W, H, onLayout]);

  const origin = useMemo(() => {
    const o = toBox(grid.crop, W, H, FACE.origin[0], FACE.origin[1]);
    return new THREE.Vector2(o.x - W / 2, -(o.y - H / 2));
  }, [grid, W, H]);

  const scanRange = useMemo(() => {
    const top = toBox(grid.crop, W, H, 0, FACE.box.y0).y;
    const bottom = toBox(grid.crop, W, H, 0, FACE.box.y1).y;
    return new THREE.Vector2(H / 2 - top, H / 2 - bottom);
  }, [grid, W, H]);

  // Raio que cobre a caixa toda a partir da origem da onda.
  const maxRadius = useMemo(
    () => Math.max(...[[-W / 2, -H / 2], [W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]].map(([x, y]) => Math.hypot(x - origin.x, y - origin.y))) + 80,
    [W, H, origin],
  );

  const fadeLeft = W >= 600 ? 1 : 0;

  // Uniforms compartilhados (estado estável, mutado no useFrame).
  const [uniforms] = useState<Record<string, THREE.IUniform>>(() => ({
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
    uCell: { value: 8 },
    uMouse: { value: new THREE.Vector2(9999, 9999) },
    uLens: { value: 0 },
    uIntro: { value: 0 },
    uWave: { value: 0 },
    uOrigin: { value: new THREE.Vector2() },
    uScan: { value: 0 },
    uScanRange: { value: new THREE.Vector2() },
    uSize: { value: new THREE.Vector2() },
    uFadeLeft: { value: 1 },
    uAtlas: { value: null },
    uPhoto: { value: null },
    uRepeat: { value: new THREE.Vector2(1, 1) },
    uOffset: { value: new THREE.Vector2() },
  }));

  // O R3F copia `uniforms` ao criar o material. O ref callback roda a cada
  // material novo (inclusive quando a grade é refeita num resize) e reaponta
  // para o objeto compartilhado que o useFrame anima.
  const bindUniforms = useCallback(
    (mat: THREE.ShaderMaterial | null) => {
      if (mat) mat.uniforms = uniforms;
    },
    [uniforms],
  );

  // Dados que mudam com o tamanho: sincroniza nos uniforms.
  /* eslint-disable react-hooks/immutability */
  useLayoutEffect(() => {
    const c = grid.crop;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uCell.value = grid.cell;
    uniforms.uOrigin.value.copy(origin);
    uniforms.uScanRange.value.copy(scanRange);
    uniforms.uSize.value.set(W, H);
    uniforms.uFadeLeft.value = fadeLeft;
    uniforms.uAtlas.value = atlas;
    uniforms.uPhoto.value = photoTex;
    uniforms.uRepeat.value.set(c.sw / c.iw, c.sh / c.ih);
    uniforms.uOffset.value.set(c.sx / c.iw, 1 - (c.sy + c.sh) / c.ih);
  }, [grid, origin, scanRange, W, H, fadeLeft, atlas, photoTex, gl, uniforms]);

  // Mouse em px locais (origem no centro do canvas).
  const pointer = useRef({ x: 9999, y: 9999, on: 0 });
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.current.x = e.clientX - r.left - r.width / 2;
      pointer.current.y = -(e.clientY - r.top - r.height / 2);
      pointer.current.on = 1;
    };
    const leave = () => (pointer.current.on = 0);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const ctrl = controls.current;
    uniforms.uTime.value += Math.min(delta, 0.05);
    uniforms.uIntro.value = ctrl?.intro ?? 1;
    uniforms.uWave.value = (ctrl?.wave ?? 0) * maxRadius;
    uniforms.uScan.value = (ctrl?.scan ?? 0) * (1 - (ctrl?.wave ?? 0));
    const m = uniforms.uMouse.value as THREE.Vector2;
    m.x += (pointer.current.x - m.x) * 0.18;
    m.y += (pointer.current.y - m.y) * 0.18;
    uniforms.uLens.value += (pointer.current.on - uniforms.uLens.value) * 0.08;
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <>
      <mesh position={[0, 0, -1]}>
        <planeGeometry args={[W, H]} />
        <shaderMaterial ref={bindUniforms} vertexShader={photoVertex} fragmentShader={photoFragment} uniforms={uniforms} />
      </mesh>
      <points key={grid.positions.length} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[grid.positions, 3]} />
          <bufferAttribute attach="attributes-aLum" args={[grid.lum, 1]} />
          <bufferAttribute attach="attributes-aSeed" args={[grid.seed, 1]} />
          <bufferAttribute attach="attributes-aLive" args={[grid.live, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={bindUniforms}
          vertexShader={glyphVertex}
          fragmentShader={glyphFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>
    </>
  );
}

type Props = {
  src: string;
  className?: string;
  focus?: [number, number];
  controls: React.RefObject<PortraitControls>;
  /** Avisa o recorte calculado, para o HUD se alinhar ao rosto. */
  onLayout: (crop: Crop, W: number, H: number) => void;
};

export default function CodePortrait({ src, className, focus = [0.5, 0.2], controls, onLayout }: Props) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fontFamily, setFontFamily] = useState<string | null>(null);
  const [visible, setVisible] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const stableFocus = useMemo<[number, number]>(() => [focus[0], focus[1]], [focus[0], focus[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let alive = true;
    const image = new Image();
    image.decoding = "async";
    image.src = src;
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains").trim() || "monospace";
    // O load() rejeita quando a fonte reserva (Arial local) não existe no
    // aparelho, comum em Android e Linux: segue mesmo assim, com a foto.
    Promise.all([image.decode(), document.fonts.load(`700 48px ${family}`).catch(() => [])]).then(() => {
      if (!alive) return;
      setFontFamily(family);
      setImg(image);
    });
    return () => {
      alive = false;
    };
  }, [src]);

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className={className} aria-hidden>
      {img && fontFamily && (
        <Canvas
          orthographic
          flat
          linear
          frameloop={visible ? "always" : "never"}
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 10], zoom: 1, near: 0.1, far: 100 }}
          gl={{ antialias: false, powerPreference: "high-performance" }}
          onCreated={({ gl }) => gl.setClearColor(new THREE.Color().setRGB(13 / 255, 11 / 255, 20 / 255, THREE.LinearSRGBColorSpace), 1)}
        >
          <PortraitScene img={img} fontFamily={fontFamily} focus={stableFocus} controls={controls} onLayout={onLayout} />
          {/* Grão e vinheta ficam no site inteiro (CSS), senão marcariam a borda do canvas. */}
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.62} luminanceSmoothing={0.2} radius={0.7} />
            <ChromaticAberration offset={new THREE.Vector2(0.0007, 0.0005)} radialModulation modulationOffset={0.35} />
          </EffectComposer>
        </Canvas>
      )}
    </div>
  );
}
