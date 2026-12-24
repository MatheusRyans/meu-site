"use client";

import { useRef } from "react";
import { EASE, GLYPHS, gsap, lockScroll, prefersReducedMotion, useGSAP } from "@/lib/motion";

const COMMAND = "ryans.exe";
const SESSION_KEY = "ryans-booted";

/** Espera fontes e imagens ficarem prontas (com teto de 4s). */
function waitForAssets(images: string[]) {
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const pics = images.map(
    (src) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = img.onerror = () => resolve();
        img.src = src;
      }),
  );
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 4000));
  return Promise.race([Promise.all([fonts, ...pics]).then(() => undefined), timeout]);
}

type Props = {
  /** Imagens que precisam estar carregadas antes de abrir o site. */
  assets: string[];
  /** Chamado quando a tela começa a abrir: o hero entra junto. */
  onReveal: () => void;
};

/**
 * Preloader "ryans.exe inicializando".
 * 1. O terminal digita o comando; a porcentagem sobe com o carregamento real.
 * 2. Em 100%: textos se desfazem em letras aleatórias, a barra de progresso
 *    sobe até o centro e se estica de ponta a ponta como uma linha de luz.
 * 3. A tela se abre a partir dessa linha (metades sobem e descem).
 * Na mesma sessão, a abertura é só a cortina (~0,5s): repetir a intro em
 * cada volta para a home seria espera pura. Com movimento reduzido, um fade.
 */
export function Preloader({ assets, onReveal }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const typed = useRef<HTMLSpanElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      lockScroll(true);

      const returning = sessionStorage.getItem(SESSION_KEY) === "1";
      const reduce = prefersReducedMotion();
      const counter = { value: 0 };
      const render = () => {
        if (percent.current) percent.current.textContent = String(Math.round(counter.value)).padStart(2, "0");
        if (bar.current) bar.current.style.transform = `scaleX(${counter.value / 100})`;
      };

      const finish = () => {
        sessionStorage.setItem(SESSION_KEY, "1");
        lockScroll(false);
      };

      // Volta na mesma sessão ou movimento reduzido: abertura curta.
      if (returning || reduce) {
        if (returning) gsap.set("[data-pre-content]", { autoAlpha: 0 });
        waitForAssets(assets).then(() => {
          onReveal();
          const tl = gsap.timeline({ onComplete: finish });
          if (reduce) tl.to(root.current, { autoAlpha: 0, duration: 0.3, ease: "power1.out" });
          else
            tl.to("[data-pre-top]", { yPercent: -100, duration: 0.5, ease: EASE.inOut })
              .to("[data-pre-bottom]", { yPercent: 100, duration: 0.5, ease: EASE.inOut }, "<");
          tl.set(root.current, { display: "none" });
        });
        return;
      }

      const exit = () => {
        const line = root.current!.querySelector<HTMLElement>("[data-pre-line]")!;
        const barBox = bar.current!.parentElement!.getBoundingClientRect();
        const centerY = window.innerHeight / 2;

        const tl = gsap.timeline({ onComplete: finish });
        tl.to(counter, { value: 100, duration: 0.45, ease: EASE.soft, onUpdate: render })
          // Textos se desfazem em letras.
          .to("[data-pre-scramble]", {
            duration: 0.5,
            scrambleText: { text: " ", chars: GLYPHS, speed: 1 },
            ease: "none",
          }, "+=0.1")
          .to("[data-pre-fade]", { autoAlpha: 0, duration: 0.35 }, "<0.15")
          // A barra vira a linha central: posiciona sobre a barra e viaja ao centro.
          .set(line, { top: barBox.top, left: barBox.left, width: barBox.width, autoAlpha: 1 })
          .set(bar.current!.parentElement, { autoAlpha: 0 })
          .to(line, { top: centerY, duration: 0.6, ease: EASE.inOut })
          .to(line, { left: 0, width: window.innerWidth, duration: 0.6, ease: EASE.inOut }, "<0.25")
          .add(onReveal)
          // A tela abre a partir da linha.
          .to("[data-pre-top]", { yPercent: -100, duration: 1.15, ease: EASE.inOut }, "<0.3")
          .to("[data-pre-bottom]", { yPercent: 100, duration: 1.15, ease: EASE.inOut }, "<")
          .to(line, { scaleY: 0, autoAlpha: 0, duration: 0.6, ease: "power2.out" }, "<0.35")
          .set(root.current, { display: "none" });
      };

      // Digitação do comando, caractere por caractere.
      const typing = { n: 0 };
      const intro = gsap.timeline();
      intro
        .to(typing, {
          n: COMMAND.length,
          duration: 0.9,
          ease: `steps(${COMMAND.length})`,
          delay: 0.35,
          onUpdate: () => {
            if (typed.current) typed.current.textContent = COMMAND.slice(0, Math.round(typing.n));
          },
        })
        .to(counter, { value: 88, duration: 1.5, ease: "power2.out", onUpdate: render }, 0.2);

      Promise.all([waitForAssets(assets), intro.then()]).then(exit);
    },
    { scope: root },
  );

  return (
    <div ref={root} data-preloader aria-hidden className="fixed inset-0 z-[90] text-white">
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
