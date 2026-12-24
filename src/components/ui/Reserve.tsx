/**
 * Reserva o espaço de um texto que é esvaziado e depois escrito por uma
 * animação (decodificar, digitar): uma cópia invisível com o texto final
 * ocupa a mesma célula do grid, então nada abaixo é empurrado quando o
 * texto aparece. `children` deve ser um único elemento.
 */
export function Reserve({ ghost, children, className = "" }: { ghost: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <span className={"grid [&>*]:[grid-area:1/1] " + className}>
      <span aria-hidden className="invisible">
        {ghost}
      </span>
      {children}
    </span>
  );
}
