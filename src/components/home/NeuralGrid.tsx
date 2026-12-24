"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Rede neural em perspectiva: uma malha de nós e conexões que ondula como
 * um terreno, se eleva sob o mouse e dispara "sinais" lima aleatórios
 * (a ideia de agentes trocando informação).
 *
 * Nós e linhas usam a MESMA função de deslocamento no vertex shader,
 * então as conexões acompanham os pontos sem nenhum cálculo na CPU.
 */

const COLORS = {
  roxo: new THREE.Color("#7b2ff7"),
  lavanda: new THREE.Color("#b69bff"),
  lima: new THREE.Color("#c8ff2e"),
};

// Deslocamento compartilhado: ondas suaves + elevação perto do mouse.
const DISPLACE = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uMouseStrength;
  uniform float uIntro;

  float field(vec2 p) {
    float w = sin(p.x * 0.32 + uTime * 0.45) * 0.38
            + cos(p.y * 0.41 - uTime * 0.32) * 0.30
            + sin((p.x + p.y) * 0.18 + uTime * 0.25) * 0.25;
    return w;
  }

  float mouseLift(vec2 p) {
    float d = distance(p, uMouse);
    return exp(-d * d / 6.0);
  }

  vec3 displace(vec3 pos) {
    float lift = mouseLift(pos.xz) * uMouseStrength;
    pos.y += field(pos.xz) * uIntro + lift * 1.4;
    // Entrada: a malha "nasce" do fundo para a frente.
    pos.z -= (1.0 - uIntro) * 14.0;
    return pos;
  }
`;

const FOG = /* glsl */ `
  float fade(float depth) {
    // Some ao longe e perto demais da câmera.
    return (1.0 - smoothstep(7.0, 26.0, depth)) * smoothstep(1.5, 4.0, depth);
  }
`;

const pointsVertex = /* glsl */ `
  ${DISPLACE}
  attribute float aPhase;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vPulse;
  varying float vLift;

  void main() {
    vec3 pos = displace(position);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    float depth = -mv.z;

    vLift = mouseLift(position.xz) * uMouseStrength;
    vPulse = pow(max(0.0, sin(uTime * 0.7 + aPhase * 6.2831)), 60.0);
    vAlpha = (1.0 - smoothstep(7.0, 26.0, depth)) * smoothstep(1.5, 4.0, depth);

    gl_PointSize = (3.2 + vPulse * 6.0 + vLift * 3.0) * uPixelRatio * (9.0 / depth);
    gl_Position = projectionMatrix * mv;
  }
`;

const pointsFragment = /* glsl */ `
  uniform vec3 uLavanda;
  uniform vec3 uLima;
  varying float vAlpha;
  varying float vPulse;
  varying float vLift;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float disc = (1.0 - smoothstep(0.15, 0.5, d));
    vec3 color = mix(uLavanda, uLima, clamp(vPulse * 1.4, 0.0, 1.0));
    float alpha = disc * vAlpha * (0.9 + vPulse * 0.1);
    gl_FragColor = vec4(color, alpha);
  }
`;

const linesVertex = /* glsl */ `
  ${DISPLACE}
  ${FOG}
  varying float vAlpha;
  varying float vLift;

  void main() {
    vec3 pos = displace(position);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vLift = mouseLift(position.xz) * uMouseStrength;
    vAlpha = fade(-mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const linesFragment = /* glsl */ `
  uniform vec3 uRoxo;
  uniform vec3 uLavanda;
  varying float vAlpha;
  varying float vLift;

  void main() {
    vec3 color = mix(mix(uRoxo, uLavanda, 0.25), uLavanda, clamp(vLift, 0.0, 1.0));
    gl_FragColor = vec4(color, vAlpha * (0.6 + vLift * 0.4));
  }
`;

/** Gera os nós (grade com jitter) e as conexões entre vizinhos. */
function buildNetwork(cols: number, rows: number) {
  const width = 34;
  const depth = 22;
  const nodes: number[] = [];
  const phases: number[] = [];

  // Pseudo-aleatório determinístico: mesma malha a cada carregamento.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c / (cols - 1) - 0.5) * width + (rand() - 0.5) * 0.5;
      const z = (r / (rows - 1) - 0.5) * depth - 4 + (rand() - 0.5) * 0.5;
      nodes.push(x, 0, z);
      phases.push(rand());
    }
  }

  const idx = (c: number, r: number) => (r * cols + c) * 3;
  const segments: number[] = [];
  const link = (a: number, b: number) =>
    segments.push(nodes[a], nodes[a + 1], nodes[a + 2], nodes[b], nodes[b + 1], nodes[b + 2]);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c < cols - 1 && rand() > 0.12) link(idx(c, r), idx(c + 1, r));
      if (r < rows - 1 && rand() > 0.12) link(idx(c, r), idx(c, r + 1));
      if (c < cols - 1 && r < rows - 1 && rand() > 0.72) link(idx(c, r), idx(c + 1, r + 1));
      if (c > 0 && r < rows - 1 && rand() > 0.82) link(idx(c, r), idx(c - 1, r + 1));
    }
  }

  return {
    nodes: new Float32Array(nodes),
    phases: new Float32Array(phases),
    segments: new Float32Array(segments),
  };
}

type SceneProps = {
  dense: boolean;
  animate: boolean;
  intro: React.RefObject<number>;
  scroll: React.RefObject<number>;
};

function Network({ dense, animate, intro, scroll }: SceneProps) {
  const gl = useThree((state) => state.gl);
  const net = useMemo(() => buildNetwork(dense ? 58 : 34, dense ? 36 : 26), [dense]);

  // Objeto estável criado uma vez; o useFrame muta os `.value` a cada frame.
  const [uniforms] = useState<Record<string, THREE.IUniform>>(() => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(999, 999) },
      uMouseStrength: { value: 0 },
      uIntro: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uRoxo: { value: COLORS.roxo },
      uLavanda: { value: COLORS.lavanda },
      uLima: { value: COLORS.lima },
  }));

  // O R3F copia o objeto `uniforms` ao criar o material. Reapontamos os dois
  // materiais para o MESMO objeto, assim o useFrame anima o que é desenhado.
  const lineMat = useRef<THREE.ShaderMaterial>(null);
  const pointMat = useRef<THREE.ShaderMaterial>(null);
  useLayoutEffect(() => {
    if (lineMat.current) lineMat.current.uniforms = uniforms;
    if (pointMat.current) pointMat.current.uniforms = uniforms;
  }, [uniforms]);

  // Mouse em coordenadas do "chão" (plano y = 0) via raycast.
  const pointer = useRef(new THREE.Vector2(0, -2));
  const hovering = useRef(false);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const floor = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const target2 = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      hovering.current = true;
    };
    const leave = () => (hovering.current = false);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  // Loop de animação do R3F: mutar uniforms e câmera por frame é o padrão
  // da lib (fora do ciclo de render do React), por isso a regra fica desligada aqui.
  /* eslint-disable react-hooks/immutability */
  useFrame((state, delta) => {
    const camera = state.camera;
    const dt = Math.min(delta, 0.05);
    if (animate) uniforms.uTime.value += dt;
    uniforms.uIntro.value = intro.current ?? 1;

    // Câmera: leve paralaxe com o mouse e mergulho com o scroll.
    const s = scroll.current ?? 0;
    const px = pointer.current.x;
    const py = pointer.current.y;
    camera.position.x += (px * 0.8 - camera.position.x) * 0.04;
    camera.position.y += (3.4 - s * 1.6 + py * 0.3 - camera.position.y) * 0.06;
    camera.position.z = 9 - s * 3;
    camera.lookAt(0, -0.4 - s * 0.6, -3);

    raycaster.setFromCamera(pointer.current, camera);
    if (raycaster.ray.intersectPlane(floor, hit)) {
      uniforms.uMouse.value.lerp(target2.set(hit.x, hit.z), 0.12);
    }
    const target = hovering.current ? 1 : 0;
    uniforms.uMouseStrength.value += (target - uniforms.uMouseStrength.value) * 0.05;
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <>
      <lineSegments frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[net.segments, 3]} />
        </bufferGeometry>
        <shaderMaterial
          ref={lineMat}
          vertexShader={linesVertex}
          fragmentShader={linesFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[net.nodes, 3]} />
          <bufferAttribute attach="attributes-aPhase" args={[net.phases, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={pointMat}
          vertexShader={pointsVertex}
          fragmentShader={pointsFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}

type Props = {
  className?: string;
  /** 0 → 1: progresso da entrada (controlado pelo GSAP do hero). */
  intro: React.RefObject<number>;
  /** 0 → 1: progresso do scroll do hero. */
  scroll: React.RefObject<number>;
};

export default function NeuralGrid({ className, intro, scroll }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  // Componente só roda no cliente (dynamic com ssr: false), então `window` existe.
  const [dense] = useState(() => window.innerWidth >= 768);
  const [animate] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    // Pausa a renderização quando o hero sai da tela.
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className={className} aria-hidden>
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ fov: 50, near: 0.1, far: 60, position: [0, 3.4, 9] }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      >
        <Network dense={dense} animate={animate} intro={intro} scroll={scroll} />
      </Canvas>
    </div>
  );
}
