"use client";

import { useRef } from "react";
import { home } from "@/content/home";
import { agentLog } from "@/lib/agents";
import { GLYPHS, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { Reserve } from "@/components/ui/Reserve";
import { Scanline } from "./Scanline";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Faixa de números, "montada por agentes" conforme a rolagem:
 * 1. @architect desenha o blueprint (grade e caixas tracejadas).
 * 2. @designer renderiza cada card (uma linha lima varre de cima para baixo).
 * 3. @data decodifica e conta cada número; @copy escreve os rótulos.
 * 4. O blueprint se dissolve e fica só o site pronto.
 * Tudo preso ao scroll (scrub): rolar para cima desmonta.
 */
export function Metrics() {
  const root = useRef<HTMLElement>(null);
  const { eyebrow, items } = home.metrics;

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const counts = q<HTMLElement>("[data-count]");
      const labels = q<HTMLElement>("[data-label]");

      if (prefersReducedMotion()) {
        gsap.set(q("[data-bp-wrap], [data-agent-chip], [data-scanline]"), { autoAlpha: 0 });
        return;
      }

      // Estado inicial: só o espaço vazio.
      gsap.set(q("[data-bp-grid]"), { autoAlpha: 0 });
      gsap.set(q("[data-bp]"), { clipPath: "inset(0% 100% 100% 0%)" });
      gsap.set(q("[data-bp-tag]"), { autoAlpha: 0 });
      gsap.set(q("[data-card]"), { clipPath: "inset(0% 0% 100% 0%)" });
      gsap.set(q("[data-scanline]"), { yPercent: 0, autoAlpha: 0 });
      gsap.set(q("[data-eyebrow]"), { autoAlpha: 0 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          // Desktop: monta enquanto os cards sobem do pé da tela até o centro.
          start: () => (window.innerWidth < 768 ? "top 70%" : "top 65%"),
          end: () => (window.innerWidth < 768 ? "bottom 90%" : "top 5%"),
          scrub: 0.4,
          invalidateOnRefresh: true,
        },
      });
      // Log só quando a montagem avança (descendo).
      const log = (...args: Parameters<typeof agentLog>) => () => {
        if ((tl.scrollTrigger?.direction ?? 1) === 1) agentLog(...args);
      };

      // 1. Blueprint.
      tl.to(q("[data-bp-grid]"), { autoAlpha: 1, duration: 0.25 }, 0)
        .to(q("[data-eyebrow]"), { autoAlpha: 1, duration: 0.2 }, 0)
        .to(q("[data-bp]"), { clipPath: "inset(0% 0% 0% 0%)", duration: 0.3, stagger: 0.07, ease: "power1.inOut" }, 0.05)
        .to(q("[data-bp-tag]"), { autoAlpha: 1, duration: 0.06, stagger: 0.02 }, 0.15)
        .call(log("architect", `grid ${items.length} col · blueprint ok`, "metrics-bp"), [], 0.3);

      // 2. Render dos cards: linha lima varre e revela.
      items.forEach((_, i) => {
        const at = 0.42 + i * 0.08;
        const card = q("[data-card]")[i];
        const line = q("[data-scanline]")[i];
        tl.set(line, { autoAlpha: 1 }, at)
          .to(card, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.28, ease: "power1.inOut" }, at)
          .to(line, { yPercent: 100, duration: 0.28, ease: "power1.inOut" }, at)
          .to(line, { autoAlpha: 0, duration: 0.05 }, at + 0.28);
      });
      tl.call(log("designer", "renderizando cards · tokens roxo/lima", "metrics-render"), [], 0.45);

      // 3. Números e rótulos.
      counts.forEach((el, i) => {
        const value = Number(el.dataset.value);
        const n = { v: 0 };
        el.textContent = "00";
        const at = 0.55 + i * 0.08;
        tl.to(n, { v: value, duration: 0.3, onUpdate: () => (el.textContent = pad(Math.round(n.v))) }, at).call(
          log("data", items[i].log, `metrics-count-${i}`),
          [],
          at + 0.3,
        );
      });
      labels.forEach((el, i) => {
        el.textContent = "";
        tl.to(el, { scrambleText: { text: el.dataset.text ?? "", chars: GLYPHS }, duration: 0.25 }, 0.62 + i * 0.08);
      });
      tl.call(log("copy", "escrevendo rótulos · ok", "metrics-copy"), [], 1);

      // 4. O andaime some.
      tl.to(q("[data-bp-wrap]"), { autoAlpha: 0, duration: 0.15 }, 1)
        .to(q("[data-agent-chip]"), { autoAlpha: 0, duration: 0.15 }, 1)
        .to(q("[data-bp-grid]"), { autoAlpha: 0.35, duration: 0.15 }, 1);
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="metrics-title" className="relative overflow-hidden bg-tinta py-28 md:py-40">
      <div data-bp-grid aria-hidden className="blueprint-grid pointer-events-none absolute inset-0" />

      <div className="relative mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <h2
          id="metrics-title"
          data-eyebrow
          className="mb-10 font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm md:mb-14"
        >
          {eyebrow}
        </h2>

        <ul className="grid gap-10 md:grid-cols-3 md:gap-5">
          {items.map((item, i) => (
            <li key={item.label} className="relative">
              {/* Blueprint do @architect */}
              <div data-bp-wrap aria-hidden className="pointer-events-none absolute -inset-px">
                <div data-bp className="absolute inset-0 border border-dashed border-lavanda/60">
                  <span className="absolute bottom-2 right-3 font-code text-xs uppercase tracking-[0.14em] text-lavanda/60">
                    w:1fr · h:auto
                  </span>
                </div>
                {["-left-[5px] -top-[5px]", "-right-[5px] -top-[5px]", "-bottom-[5px] -left-[5px]", "-bottom-[5px] -right-[5px]"].map((pos) => (
                  <span
                    key={pos}
                    data-bp-tag
                    className={`absolute ${pos} grid size-[9px] place-items-center font-code text-xs leading-none text-lavanda`}
                  >
                    +
                  </span>
                ))}
                <span
                  data-bp-tag
                  className="absolute -top-6 left-0 font-code text-xs uppercase tracking-[0.14em] text-lavanda/80"
                >
                  @architect · bloco_{pad(i + 1)}
                </span>
              </div>

              {/* Card renderizado */}
              <div
                data-card
                className="relative flex min-h-[240px] flex-col justify-between gap-8 border border-white/10 bg-white/[0.025] p-6 sm:p-8 md:min-h-[300px]"
              >
                <Scanline />
                <div className="flex items-center justify-between font-code text-xs uppercase tracking-[0.14em]">
                  <span className="text-white/35">{pad(i + 1)}</span>
                  <span data-agent-chip aria-hidden className="rounded-full border border-lima/30 px-2 py-0.5 text-lima/80">
                    @data
                  </span>
                </div>

                <p className="sr-only">
                  {item.value} {item.label}: {item.detail}
                </p>
                <p aria-hidden className="font-brand text-[clamp(5rem,10vw,9rem)] font-medium leading-[0.85] tracking-[-0.05em] text-white tabular-nums">
                  <span data-count data-value={item.value}>
                    {pad(item.value)}
                  </span>
                </p>

                <div aria-hidden>
                  <Reserve ghost={item.label} className="font-body text-lg text-white sm:text-xl">
                    <span data-label data-text={item.label}>
                      {item.label}
                    </span>
                  </Reserve>
                  <p className="mt-1 font-code text-xs uppercase tracking-[0.12em] text-white/45">{item.detail}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
