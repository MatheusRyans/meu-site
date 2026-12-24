"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";
import type Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, CustomEase, useGSAP);

/** Caracteres do "idioma" visual do site (retrato em código, textos que decodificam). */
export const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Curvas usadas no site inteiro. */
export const EASE = {
  out: "expo.out",
  inOut: "expo.inOut",
  soft: "power3.out",
} as const;

/** Instância única do Lenis, criada pelo <SmoothScroll />. */
let lenis: Lenis | null = null;

let locked = false;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
  if (lenis && locked) lenis.stop();
}

/**
 * Trava/destrava o scroll (ex.: durante o preloader). Funciona mesmo se
 * for chamado antes do Lenis existir: o estado é aplicado quando ele nasce.
 */
export function lockScroll(value: boolean) {
  locked = value;
  document.documentElement.style.overflow = value ? "hidden" : "";
  if (value) lenis?.stop();
  else lenis?.start();
}

export function getLenis() {
  return lenis;
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export { gsap, ScrollTrigger, SplitText, CustomEase, useGSAP };
