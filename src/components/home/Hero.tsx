"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { home } from "@/content/home";
import { site } from "@/content/site";
import { EASE, GLYPHS, ScrollTrigger, getLenis, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { useMagnetic } from "@/lib/useMagnetic";
import { agentLog } from "@/lib/agents";
import type { PortraitControls } from "./portrait/CodePortrait";
import { FaceScanHud, type HudLayout } from "./portrait/FaceScanHud";
import type { Crop } from "./portrait/face";

// WebGL só no cliente.
const CodePortrait = dynamic(() => import("./portrait/CodePortrait"), { ssr: false });

const HERO_PHOTO = "/hero/matheus.webp";

/** O preloader saiu antes do JavaScript: o texto já apareceu, sem animação. */
const textShown = () => document.documentElement.dataset.boot === "late";

/**
 * Hero: texto à esquerda e o retrato em código à direita.
 * 1. Fim do preloader → letras surgem, título entra, scanner facial liga.
 * 2. Scroll → hero fica preso; uma onda nasce no rosto e troca as letras
 *    pela foto real; depois a página segue.
 */
export function Hero({ play }: { play: boolean }) {
  const root = useRef<HTMLElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const controls = useRef<PortraitControls>({ intro: 0, wave: 0, scan: 0 });
  const [layout, setLayout] = useState<HudLayout>(null);

  const onLayout = useCallback((crop: Crop, W: number, H: number) => {
    setLayout((prev) =>
      prev && prev.W === W && prev.H === H && prev.crop.sx === crop.sx && prev.crop.sy === crop.sy ? prev : { crop, W, H },
    );
  }, []);

  useMagnetic(root);

  // Pelo teclado: o texto já se despediu com a rolagem, então volta ao topo.
  const showCopy = (e: React.FocusEvent<HTMLElement>) => {
    if (window.scrollY < 4 || !e.target.matches(":focus-visible")) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  };

  // O 3D é pesado: só carrega depois da abertura, com o navegador livre.
  const [portrait, setPortrait] = useState(false);
  useEffect(() => {
    if (!play) return;
    const load = () => setPortrait(true);
    if (typeof window.requestIdleCallback !== "function") {
      const id = setTimeout(load, 200);
      return () => clearTimeout(id);
    }
    const id = window.requestIdleCallback(load, { timeout: 1000 });
    return () => window.cancelIdleCallback(id);
  }, [play]);

  // Estado inicial (antes de pintar).
  useGSAP(
    () => {
      // O texto já está na tela (o JavaScript demorou): não esconde de novo.
      if (textShown()) return;
      gsap.set("[data-hero-fade]", { autoAlpha: 0, y: 24 });
      gsap.set("[data-hero-title]", { autoAlpha: 0 });
    },
    { scope: root },
  );

  // HUD do rosto escondido até o scanner ligar (reaplicado se o layout mudar).
  useGSAP(
    () => {
      if (!layout || controls.current.scan >= 1) return;
      gsap.set("[data-scan-box], [data-scan-mesh], [data-scan-points] > g", { autoAlpha: 0 });
    },
    { scope: root, dependencies: [layout] },
  );

  // Entrada do texto e do retrato + pin com a onda (não depende do layout do HUD).
  useGSAP(
    () => {
      if (!play) return;
      const reduce = prefersReducedMotion();
      const c = controls.current;

      const tl = gsap.timeline({ defaults: { ease: EASE.out } });
      tl.to(c, { intro: 1, duration: reduce ? 0.01 : 2.2, ease: "power2.inOut" }, 0);

      if (!textShown()) {
        gsap.set("[data-hero-title]", { autoAlpha: 1 });
        // Cada parte sobe de dentro de um recorte; a folga evita cortar g e p.
        tl.fromTo(
          "[data-hero-line]",
          { yPercent: 60, clipPath: "inset(0% 0% 100% 0%)" },
          { yPercent: 0, clipPath: "inset(-10% -10% -25% -10%)", duration: 1, stagger: 0.09, clearProps: "clipPath,transform" },
          0.1,
        )
          .to("[data-hero-fade]", { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06 }, 0.2)
          .add(() => {
            const eyebrow = root.current?.querySelector<HTMLElement>("[data-hero-eyebrow]");
            if (eyebrow) gsap.to(eyebrow, { duration: 1.2, scrambleText: { text: home.hero.eyebrow, chars: GLYPHS, speed: 0.6 } });
          }, 0.2);
      }

      tl
        .to(c, { scan: 1, duration: 0.6 }, 1.6)
        .call(() => agentLog("designer", "retrato em código renderizado", "hero-portrait"), [], 1.2)
        .call(() => agentLog("data", "scanner facial · match 98,7%", "hero-scan"), [], 2.4)
        .call(() => agentLog("architect", "hero montado · aguardando scroll", "hero-done"), [], 3.4);
      if (reduce) {
        // Sem pin nem onda: um gatilho no topo dispararia na hora e
        // deixaria o título e os botões invisíveis.
        tl.progress(1);
        return;
      }

      // Hero preso: o HUD sai, a onda revela a foto, o texto se despede.
      const pin = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: () => (window.innerWidth < 1024 ? "+=80%" : "+=120%"),
          pin: true,
          scrub: 0.4,
        },
      });
      pin
        .to(hud.current, { autoAlpha: 0, duration: 0.15, ease: "none" }, 0)
        .to(c, { wave: 1, duration: 1, ease: "power1.inOut" }, 0.05)
        .to("[data-hero-copy]", { yPercent: -8, opacity: 0, duration: 0.4, ease: "power1.in" }, 0.7);
      // O pin adiciona altura à página: recalcula os gatilhos das seções abaixo.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    },
    { scope: root, dependencies: [play] },
  );

  // Scanner facial: caixa, pontos, malha e etiquetas (precisa do layout do rosto).
  useGSAP(
    () => {
      if (!play || !layout) return;
      const labels = gsap.utils.toArray<HTMLElement>("[data-scan-label]");
      if (prefersReducedMotion()) {
        gsap.set("[data-scan-box], [data-scan-mesh], [data-scan-points] > g", { autoAlpha: 1 });
        labels.forEach((el) => (el.textContent = el.dataset.text ?? ""));
        return;
      }
      const tl = gsap.timeline({ delay: 1.7, defaults: { ease: EASE.out } });
      tl.fromTo("[data-scan-box]", { autoAlpha: 0, scale: 1.08, transformOrigin: "50% 50%" }, { autoAlpha: 1, scale: 1, duration: 0.8 }, 0)
        .to("[data-scan-points] > g", { autoAlpha: 1, duration: 0.3, stagger: 0.07 }, 0.2)
        .to("[data-scan-mesh]", { autoAlpha: 1, duration: 0.6 }, 0.5);
      labels.forEach((el, i) =>
        tl.to(el, { duration: 1, scrambleText: { text: el.dataset.text ?? "", chars: GLYPHS, speed: 0.6, revealDelay: 0.25 }, ease: "none" }, 0.3 + i * 0.12),
      );
    },
    { scope: root, dependencies: [play, layout] },
  );

  return (
    <section
      ref={root}
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] overflow-hidden bg-tinta"
    >
      {/* Retrato em código */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[54svh] max-lg:[@media(max-height:700px)]:top-[52px] max-lg:[@media(max-height:700px)]:h-[28svh] lg:inset-x-auto lg:bottom-0 lg:right-0 lg:top-auto lg:h-[96svh] lg:w-[min(56vw,860px)]">
        {portrait && <CodePortrait src={HERO_PHOTO} className="absolute inset-0" controls={controls} onLayout={onLayout} />}
        <div ref={hud} className="absolute inset-0">
          <FaceScanHud layout={layout} />
        </div>
        <p className="sr-only">{home.hero.photoAlt}</p>
      </div>

      {/* Leitura: funde a base no mobile */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--color-tinta)_10%,transparent_50%)] lg:hidden" />

      {/* Texto */}
      <div
        data-hero-copy
        onFocusCapture={showCopy}
        className="relative mx-auto flex w-full max-w-[1440px] flex-col justify-end px-6 pb-10 pt-[42svh] max-lg:[@media(max-height:700px)]:pb-6 max-lg:[@media(max-height:700px)]:pt-[39svh] sm:px-10 lg:justify-center lg:pb-0 lg:pt-0 lg:px-16"
      >
        <div className="max-w-[760px]">
          <p data-hero-fade className="mb-4 font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm lg:mb-6">
            <span data-hero-eyebrow>{home.hero.eyebrow}</span>
            <span className="cursor-block ml-2" />
          </p>

          {/* O "IA" é o destaque; a frase continua inteira para leitor de tela e busca. */}
          <h1 id="hero-title" data-hero-title className="font-brand font-medium text-white">
            <span data-hero-line className="block text-[clamp(1.3rem,6.1vw,3rem)] leading-[1.15] tracking-[-0.03em] lg:text-[clamp(1.75rem,3.3vw,3rem)]">
              {home.hero.titleStart}{" "}
            </span>
            <span className="mt-1 flex items-baseline gap-[0.16em] text-[clamp(1.5rem,7vw,4.2rem)] leading-none tracking-[-0.04em] lg:text-[clamp(1.5rem,4.6vw,4.2rem)]">
              <span
                data-hero-line
                className="-ml-[0.07em] inline-block bg-gradient-to-r from-roxo to-lavanda bg-clip-text pr-[0.05em] text-[clamp(7.5rem,min(35vw,24svh),18rem)] leading-[0.86] tracking-[-0.06em] text-transparent lg:text-[clamp(8.6rem,min(20vw,34svh),18rem)]"
              >
                {home.hero.titleAccent}
              </span>{" "}
              <span data-hero-line className="inline-block whitespace-nowrap">
                {home.hero.titleEnd}
              </span>
            </span>
          </h1>

          <p data-hero-fade className="mt-5 max-w-[500px] font-body text-base leading-relaxed text-white/65 sm:text-lg lg:mt-7">
            {home.hero.subtitle}
          </p>

          <div data-hero-fade className="mt-7 flex flex-wrap items-center gap-x-0 gap-y-2 min-[380px]:gap-x-2 max-lg:[@media(max-height:700px)]:mt-5 lg:mt-10">
            <span data-magnetic className="-m-2 inline-block p-2">
              <a
                href="#projetos"
                className="group inline-flex items-center gap-3 rounded-full bg-roxo py-2 pl-4 pr-2 min-[380px]:pl-6 font-body text-sm font-medium text-white press hover:bg-[#8d47ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
              >
                <span data-magnetic-inner>{home.hero.ctaPrimary}</span>
                <span className="grid size-9 place-items-center rounded-full bg-white text-tinta transition-transform duration-200 ease-[var(--ease-reveal)] group-hover:rotate-45">
                  <ArrowDownRight className="size-4" aria-hidden />
                </span>
              </a>
            </span>
            <span data-magnetic className="inline-block py-2 pl-2 min-[380px]:pr-2">
              <a
                href={`mailto:${site.email}`}
                className="group inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-[15px] min-[380px]:px-6 font-body text-sm font-medium text-white press hover:border-lavanda hover:text-lavanda focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
              >
                <span data-magnetic-inner className="inline-flex items-center gap-2">
                  {home.hero.ctaSecondary}
                  <ArrowUpRight className="size-4" aria-hidden />
                </span>
              </a>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
