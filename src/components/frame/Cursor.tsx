"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";

const INTERACTIVE = "a, button, [role='button'], input, textarea, select, label, [data-cursor]";

/**
 * Cursor da marca: o bloco lima. Sobre links e botões o bloco some e um
 * anel lavanda cresce no lugar (só scale/opacity, sem mexer no layout).
 * Só aparece com mouse (pointer fino).
 */
export function Cursor() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    document.documentElement.classList.add("has-cursor");
    // Movimento reduzido: acompanha o mouse sem o atraso decorativo.
    const follow = prefersReducedMotion() ? 0 : 0.35;
    const xTo = gsap.quickTo(node, "x", { duration: follow, ease: "power3.out" });
    const yTo = gsap.quickTo(node, "y", { duration: follow, ease: "power3.out" });
    let hovering = false;
    let shown = false;

    const move = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      if (!shown) {
        shown = true;
        gsap.set(node, { x: e.clientX, y: e.clientY });
        gsap.to(node, { autoAlpha: 1, duration: 0.3 });
      }
      const over = !!(e.target as Element | null)?.closest?.(INTERACTIVE);
      if (over !== hovering) {
        hovering = over;
        node.dataset.state = over ? "hover" : "idle";
      }
    };
    const leave = () => {
      shown = false;
      gsap.to(node, { autoAlpha: 0, duration: 0.2 });
    };
    const down = () => gsap.to(node, { scale: 0.8, duration: 0.15, ease: "power2.out" });
    const up = () => gsap.to(node, { scale: 1, duration: 0.25, ease: "back.out(1.7)" });

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <div ref={el} aria-hidden data-state="idle" className="brand-cursor pointer-events-none fixed left-0 top-0 z-[200] invisible opacity-0">
      <span />
      <i />
    </div>
  );
}
