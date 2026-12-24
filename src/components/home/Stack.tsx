"use client";

import { Fragment, useRef } from "react";
import { home } from "@/content/home";
import { agentLog } from "@/lib/agents";
import { EASE, GLYPHS, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Stack como diagrama de camadas (IA → modelos → backend → dados → nuvem).
 * Conforme a rolagem, o @architect desenha cada camada e as ligações, e o
 * @data "carrega" cada módulo (barra lima). Depois de montado, pulsos de
 * dados descem pelas ligações.
 */
export function Stack() {
  const root = useRef<HTMLElement>(null);
  const { eyebrow, title, layers } = home.stack;
  const total = layers.reduce((n, l) => n + l.modules.length, 0);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) return;

      gsap.from(q("[data-eyebrow]"), {
        scrollTrigger: { trigger: root.current, start: "top 85%" },
        autoAlpha: 0,
        y: 8,
        duration: 0.8,
        ease: EASE.out,
      });
      gsap.from(q("[data-stack-title]"), {
        scrollTrigger: { trigger: root.current, start: "top 80%" },
        autoAlpha: 0,
        y: 30,
        duration: 1.1,
        ease: "expo.out",
      });

      const rows = q<HTMLElement>("[data-layer]");
      const links = q<HTMLElement>("[data-link]");
      const groups = q<HTMLElement>("[data-links]");
      gsap.set(q("[data-layer-frame]"), { clipPath: "inset(0% 100% 0% 0%)" });
      gsap.set(q("[data-layer-name]"), { autoAlpha: 0 });
      gsap.set(q("[data-layer-role]"), { autoAlpha: 0 });
      gsap.set(q("[data-mod]"), { autoAlpha: 0, y: 6 });
      gsap.set(q("[data-bar]"), { scaleX: 0 });
      gsap.set(links, { scaleY: 0, transformOrigin: "50% 0%" });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: q("[data-diagram]")[0], start: "top 75%", end: "bottom 65%", scrub: 0.4 },
      });
      const once = (...args: Parameters<typeof agentLog>) => () => {
        if ((tl.scrollTrigger?.direction ?? 1) === 1) agentLog(...args);
      };

      tl.call(once("architect", `diagrama de sistema · ${layers.length} camadas`, "stack-start"), [], 0.01);
      rows.forEach((row, i) => {
        const at = (i / rows.length) * 0.9;
        const r = gsap.utils.selector(row);
        const name = r<HTMLElement>("[data-layer-name]")[0];
        tl.to(r("[data-layer-frame]"), { clipPath: "inset(0% 0% 0% 0%)", duration: 0.08, ease: "power1.inOut" }, at)
          .to(name, { autoAlpha: 1, duration: 0.01 }, at)
          .to(name, { scrambleText: { text: name.dataset.text ?? "", chars: GLYPHS }, duration: 0.08 }, at)
          .to(r("[data-layer-role]"), { autoAlpha: 1, duration: 0.05 }, at + 0.05)
          .to(r("[data-mod]"), { autoAlpha: 1, y: 0, duration: 0.03, stagger: 0.012 }, at + 0.04)
          .to(r("[data-bar]"), { scaleX: 1, duration: 0.04, stagger: 0.012 }, at + 0.05);
        if (groups[i]) tl.to(groups[i].querySelectorAll("[data-link]"), { scaleY: 1, duration: 0.05, stagger: 0.01 }, at + 0.12);
      });
      tl.call(once("data", `${total} módulos carregados · stack ok`, "stack-end"), [], 0.98);
    },
    { scope: root },
  );

  return (
    <section ref={root} id="stack" aria-labelledby="stack-title" className="relative bg-tinta py-28 md:py-40">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <p data-eyebrow className="mb-6 font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm">
          {eyebrow}
        </p>
        <h2
          id="stack-title"
          data-stack-title
          className="max-w-[900px] font-brand text-[clamp(2.2rem,4.6vw,4.4rem)] font-medium leading-[1] tracking-[-0.04em] text-white"
        >
          {title}
        </h2>

        <div data-diagram className="mt-14 md:mt-20">
          {layers.map((layer, i) => (
            <Fragment key={layer.name}>
              <div data-layer className="relative">
                <div
                  data-layer-frame
                  className="grid gap-5 border border-white/10 bg-white/[0.02] p-5 sm:p-7 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:items-center md:gap-10"
                >
                  <div>
                    <p className="font-code text-xs uppercase tracking-[0.14em] text-white/35">L{pad(i + 1)}</p>
                    <h3 className="mt-2 font-body text-lg font-medium text-white sm:text-xl">
                      <span className="sr-only">{layer.name}</span>
                      <span data-layer-name data-text={layer.name} aria-hidden>
                        {layer.name}
                      </span>
                    </h3>
                    <p data-layer-role className="mt-1 font-body text-sm text-white/45">
                      {layer.role}
                    </p>
                  </div>
                  <ul className="flex flex-wrap gap-2" aria-label={`Tecnologias: ${layer.name}`}>
                    {layer.modules.map((m) => (
                      <li
                        key={m}
                        data-mod
                        className="relative overflow-hidden border border-white/12 bg-tinta px-3 py-2 font-code text-xs uppercase tracking-[0.1em] text-white/80 sm:text-xs"
                      >
                        {m}
                        <span data-bar aria-hidden className="absolute inset-x-0 bottom-0 h-px origin-left bg-lima/70" />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {i < layers.length - 1 && (
                <div data-links aria-hidden className="relative h-12 md:ml-[340px]">
                  {["18%", "50%", "82%"].map((x, k) => (
                    <span
                      key={x}
                      data-link
                      className="absolute inset-y-0 w-px overflow-hidden bg-[repeating-linear-gradient(to_bottom,rgb(182_155_255/0.5)_0_4px,transparent_4px_8px)]"
                      style={{ left: x }}
                    >
                      <span className="flow-pulse" style={{ animationDelay: `${(i * 0.35 + k * 0.6) % 1.8}s` }} />
                    </span>
                  ))}
                </div>
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
