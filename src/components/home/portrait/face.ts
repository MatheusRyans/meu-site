/**
 * Geometria do rosto na foto do hero, em coordenadas normalizadas da IMAGEM
 * (0–1, origem no canto superior esquerdo). Usada pelo scanner facial e pela
 * onda que revela a foto. Se trocar a foto, reajuste estes pontos.
 */
export const FACE = {
  box: { x0: 0.4, y0: 0.14, x1: 0.785, y1: 0.55 },
  landmarks: {
    olhoEsq: [0.477, 0.335],
    olhoDir: [0.633, 0.325],
    nariz: [0.553, 0.378],
    boca: [0.557, 0.436],
    queixo: [0.57, 0.535],
  },
  /** Ponto de onde a onda nasce (ponta do nariz). */
  origin: [0.553, 0.378],
} as const;

export type Crop = { sx: number; sy: number; sw: number; sh: number; iw: number; ih: number };

/**
 * Recorte "object-cover" da imagem para uma caixa W×H, ancorado em focus
 * (0–1). Retorna a região da imagem que aparece.
 */
export function coverCrop(iw: number, ih: number, W: number, H: number, focusX = 0.5, focusY = 0.2): Crop {
  const box = W / H;
  const img = iw / ih;
  if (img > box) {
    const sw = ih * box;
    return { sx: (iw - sw) * focusX, sy: 0, sw, sh: ih, iw, ih };
  }
  const sh = iw / box;
  return { sx: 0, sy: (ih - sh) * focusY, sw: iw, sh, iw, ih };
}

/** Converte um ponto normalizado da imagem para px da caixa (origem no topo esquerdo). */
export function toBox(crop: Crop, W: number, H: number, u: number, v: number) {
  return {
    x: ((u * crop.iw - crop.sx) / crop.sw) * W,
    y: ((v * crop.ih - crop.sy) / crop.sh) * H,
  };
}
