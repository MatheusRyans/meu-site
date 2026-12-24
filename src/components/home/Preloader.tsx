"use client";

import { useRef } from "react";
import { EASE, GLYPHS, gsap, lockScroll, prefersReducedMotion, useGSAP } from "@/lib/motion";

const COMMAND = "ryans.exe";
const SESSION_KEY = "ryans-booted";

/** Teto da abertura, do primeiro quadro até a tela aberta (ms). */
const BUDGET = 1900;
/** Sobrando menos que isto, não cabe a sequência completa: só a cortina. */
const MIN_FULL = 1400;

type Props = {
  /** Chamado quando a tela começa a abrir: o hero entra junto. */
  onReveal: () => void;
};

/**
 * Preloader "ryans.exe inicializando", com no máximo 2 segundos.
 * 1. O terminal digita o comando e a porcentagem sobe.
 * 2. Os textos se desfazem em letras e a barra vira uma linha de luz no centro.
 * 3. A tela se abre a partir dessa linha (metades sobem e descem).
 * Não espera a foto: o retrato surge quando fica pronto.
 * Se o JavaScript demorar, o CSS (`.preloader`) tira a tela sozinho e o hero
 * já aparece montado (`data-boot="late"`). Na mesma sessão, a abertura é só a
 * cortina (~0,5s). Com movimento reduzido, não há abertura.
 */
export function Preloader({ onReveal }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const typed = useRef<HTMLSpanElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const returning = sessionStorage.getItem(SESSION_KEY) === "1";
      // Há quanto tempo a tela está coberta, contando a espera pelo JavaScript.
      const elapsed = Number(el.getAnimations()[0]?.currentTime ?? 0);
      const late = prefersReducedMotion() || elapsed > BUDGET - 400;
      document.documentElement.dataset.boot = late ? "late" : "ok";
      sessionStorage.setItem(SESSION_KEY, "1");

      if (late) {
        onReveal();
        return;
      }

      // A partir daqui quem abre a tela é o GSAP.
      el.style.animation = "none";
      lockScroll(true);
      const finish = () => {
        el.style.display = "none";
        lockScroll(false);
      };
      const left = BUDGET - elapsed;

      if (returning || left < MIN_FULL) {
        gsap.set("[data-pre-content]", { autoAlpha: 0 });
        onReveal();
        gsap
          .timeline({ onComplete: finish })
          .to("[data-pre-top]", { yPercent: -100, duration: 0.4, ease: EASE.inOut })
          .to("[data-pre-bottom]", { yPercent: 100, duration: 0.4, ease: EASE.inOut }, "<");
        return;
      }

      const line = el.querySelector<HTMLElement>("[data-pre-line]")!;
      const barBox = bar.current!.parentElement!.getBoundingClientRect();
      const counter = { value: 0 };
      const typing = { n: 0 };

      const tl = gsap.timeline({ onComplete: finish });
      // Digitação do comando e porcentagem, juntas.
      tl.to(typing, {
        n: COMMAND.length,
        duration: 0.5,
        ease: `steps(${COMMAND.length})`,
        onUpdate: () => {
          if (typed.current) typed.current.textContent = COMMAND.slice(0, Math.round(typing.n));
        },
      }, 0.05)
        .to(counter, {
          value: 100,
          duration: 0.7,
          ease: "power2.out",
          onUpdate: () => {
            if (percent.current) percent.current.textContent = String(Math.round(counter.value)).padStart(2, "0");
            if (bar.current) bar.current.style.transform = `scaleX(${counter.value / 100})`;
          },
        }, 0)
        // Textos se desfazem em letras.
        .to("[data-pre-scramble]", { duration: 0.25, scrambleText: { text: " ", chars: GLYPHS, speed: 1 }, ease: "none" }, 0.75)
        .to("[data-pre-fade]", { autoAlpha: 0, duration: 0.2 }, 0.8)
        // A barra vira a linha central.
        .set(line, { top: barBox.top, left: barBox.left, width: barBox.width, autoAlpha: 1 }, 0.8)
        .set(bar.current!.parentElement, { autoAlpha: 0 }, 0.8)
        .to(line, { top: window.innerHeight / 2, left: 0, width: window.innerWidth, duration: 0.45, ease: EASE.inOut }, 0.8)
        .call(onReveal, [], 1.05)
        // A tela abre a partir da linha.
        .to("[data-pre-top]", { yPercent: -100, duration: 0.6, ease: EASE.inOut }, 1.15)
        .to("[data-pre-bottom]", { yPercent: 100, duration: 0.6, ease: EASE.inOut }, 1.15)
        .to(line, { scaleY: 0, autoAlpha: 0, duration: 0.3, ease: "power2.out" }, 1.35);
      // Se o JavaScript comeu parte do tempo, a sequência acelera para caber.
      tl.timeScale(Math.max(1, (tl.duration() * 1000) / left));
    },
    { scope: root },
  );

  return (
    <div ref={root} data-preloader aria-hidden className="preloader fixed inset-0 z-[90] text-white">
      {/* Metades que se abrem */}
      <div data-pre-top className="absolute inset-x-0 top-0 h-1/2 bg-tinta" />
      <div data-pre-bottom className="absolute inset-x-0 bottom-0 h-1/2 bg-tinta" />

      {/* Linha de luz */}
      <div
        data-pre-line
        className="invisible absolute h-px origin-center bg-lima shadow-[0_0_18px_2px_rgba(200,255,46,0.65)]"
      />

      <div data-pre-content className="relative flex h-full flex-col justify-between p-6 sm:p-10">
        <p data-pre-scramble className="font-code text-xs uppercase tracking-[0.2em] text-lavanda/70">
          dev.ryans // boot
        </p>

        <p className="font-code text-2xl sm:text-4xl">
          <span data-pre-fade className="text-roxo">&gt; </span>
          <span ref={typed} data-pre-scramble />
          <span data-pre-fade className="cursor-block ml-1" />
        </p>

        <div className="flex items-end justify-between gap-6">
          <div className="h-px flex-1 bg-white/10">
            <div ref={bar} className="h-px origin-left scale-x-0 bg-lima" />
          </div>
          <p className="font-brand text-6xl font-medium leading-none tabular-nums sm:text-8xl">
            <span ref={percent} data-pre-scramble>00</span>
            <span data-pre-fade className="text-lavanda">%</span>
          </p>
        </div>
      </div>
    </div>
  );
}
