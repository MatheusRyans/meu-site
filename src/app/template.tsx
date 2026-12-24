"use client";

import { usePathname } from "next/navigation";

/**
 * Transição entre páginas: fade + leve subida (em CSS).
 * A home fica de fora: ela é `position: fixed`, e um ancestral com transform
 * vira a referência dela e a colapsa até a animação acabar (salto de layout).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const isHome = usePathname() === "/";
  return <div className={isHome ? undefined : "rise-in"}>{children}</div>;
}
