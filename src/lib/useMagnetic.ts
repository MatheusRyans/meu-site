"use client";

import { useEffect } from "react";
import { gsap } from "@/lib/motion";

/**
 * Botões magnéticos: elementos com `data-magnetic` dentro de `scope` são
 * puxados em direção ao cursor quando ele se aproxima, e o conteúdo
 * (`data-magnetic-inner`) se move um pouco mais, dando profundidade.
 * Só em mouse (pointer fino) e sem "reduzir movimento".
 */
export function useMagnetic(scope: React.RefObject<HTMLElement | null>, strength = 0.35) {
  useEffect(() => {
    const root = scope.current;
    if (!root) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cleanups = [...root.querySelectorAll<HTMLElement>("[data-magnetic]")].map((el) => {
      const inner = el.querySelector<HTMLElement>("[data-magnetic-inner]");
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
      const ixTo = inner && gsap.quickTo(inner, "x", { duration: 0.6, ease: "power3.out" });
      const iyTo = inner && gsap.quickTo(inner, "y", { duration: 0.6, ease: "power3.out" });

      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        xTo(dx * strength);
        yTo(dy * strength);
        ixTo?.(dx * strength * 0.5);
        iyTo?.(dy * strength * 0.5);
      };
      const leave = () => {
        gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.8)" });
        if (inner) gsap.to(inner, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.8)" });
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      };
    });
    return () => cleanups.forEach((fn) => fn());
  }, [scope, strength]);
}
