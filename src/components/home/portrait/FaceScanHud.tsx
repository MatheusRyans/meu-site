"use client";

import { FACE, toBox, type Crop } from "./face";

export type HudLayout = { crop: Crop; W: number; H: number } | null;

const BRACKET = 16;

/**
 * Camada HTML/SVG do scanner facial, alinhada ao rosto pelo mesmo recorte
 * do retrato: cantoneiras na caixa do rosto, pontos de referência ligados
 * por linhas finas e as etiquetas de identificação.
 * A animação (entrada, scramble, saída) é feita pelo Hero via GSAP,
 * usando os atributos data-scan-*.
 */
export function FaceScanHud({ layout }: { layout: HudLayout }) {
  if (!layout) return null;
  const { crop, W, H } = layout;
  const tl = toBox(crop, W, H, FACE.box.x0, FACE.box.y0);
  const br = toBox(crop, W, H, FACE.box.x1, FACE.box.y1);
  const pts = Object.values(FACE.landmarks).map(([u, v]) => toBox(crop, W, H, u, v));
  const [olhoEsq, olhoDir, nariz, boca, queixo] = pts;
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  const corner = (x: number, y: number, dx: number, dy: number) =>
    `M ${x + dx * BRACKET} ${y} L ${x} ${y} L ${x} ${y + dy * BRACKET}`;

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${W} ${H}`}>
        <g data-scan-box fill="none" stroke="var(--color-lima)" strokeWidth="1.25">
          <path d={corner(tl.x, tl.y, 1, 1)} />
          <path d={corner(br.x, tl.y, -1, 1)} />
          <path d={corner(tl.x, br.y, 1, -1)} />
          <path d={corner(br.x, br.y, -1, -1)} />
        </g>
        <g data-scan-mesh fill="none" stroke="var(--color-lavanda)" strokeOpacity="0.45" strokeWidth="0.75">
          <polyline points={`${olhoEsq.x},${olhoEsq.y} ${nariz.x},${nariz.y} ${olhoDir.x},${olhoDir.y} ${olhoEsq.x},${olhoEsq.y}`} />
          <polyline points={`${nariz.x},${nariz.y} ${boca.x},${boca.y} ${queixo.x},${queixo.y}`} />
        </g>
        <g data-scan-points fill="var(--color-lima)">
          {pts.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <rect x={-2} y={-2} width={4} height={4} />
              <circle r={7} fill="none" stroke="var(--color-lima)" strokeOpacity="0.5" strokeWidth="0.75" />
            </g>
          ))}
        </g>
      </svg>

      <div
        className="absolute hidden font-code text-[10px] uppercase leading-relaxed tracking-[0.14em] text-lima md:block md:text-[11px]"
        style={{ left: tl.x, top: tl.y - 34, width: Math.max(w, 180) }}
      >
        <p data-scan-label data-text="ID · MATHEUS_RYAN">&nbsp;</p>
        <p data-scan-label data-text="DEV · IA · SALVADOR_BA" className="text-lavanda/80">&nbsp;</p>
      </div>
      <div
        className="absolute hidden font-code text-[10px] uppercase tracking-[0.14em] text-lima md:block md:text-[11px]"
        style={{ left: tl.x, top: br.y + 10 }}
      >
        <p data-scan-label data-text="MATCH 98,7% · VERIFICADO">&nbsp;</p>
      </div>
      <div
        className="absolute hidden font-code text-[10px] uppercase leading-relaxed tracking-[0.14em] text-lavanda/70 md:block"
        style={{ left: br.x + 14, top: tl.y + h * 0.35 }}
      >
        <p data-scan-label data-text="LAT -12.97">&nbsp;</p>
        <p data-scan-label data-text="LON -38.50">&nbsp;</p>
        <p data-scan-label data-text="AGENTS 03">&nbsp;</p>
      </div>
    </div>
  );
}
