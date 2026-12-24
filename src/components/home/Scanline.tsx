/**
 * Linha lima que "renderiza" um bloco de cima para baixo. A camada ocupa o
 * bloco inteiro e a linha fica no topo dela: anime `yPercent` de 0 a 100
 * (só transform, sem recalcular layout a cada quadro).
 */
export function Scanline({ className = "" }: { className?: string }) {
  return (
    <span data-scanline aria-hidden className={"pointer-events-none absolute inset-0 " + className}>
      <span className="absolute inset-x-0 top-0 h-px bg-lima shadow-[0_0_14px_2px_rgba(200,255,46,0.55)]" />
    </span>
  );
}
