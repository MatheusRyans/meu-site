"use client";

import { usePathname } from "next/navigation";

/**
 * Transição entre páginas: fade + leve subida (em CSS).
 * A home fica de fora: um ancestral com transform quebraria o `position: fixed`
 * dos pins do ScrollTrigger e do preloader.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const isHome = usePathname() === "/";
  return <div className={isHome ? undefined : "rise-in"}>{children}</div>;
}
