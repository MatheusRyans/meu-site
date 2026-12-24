"use client";

import { Fragment, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { home } from "@/content/home";
import { getProject, type Project } from "@/content/site";
import { agentLog } from "@/lib/agents";
import { EASE, GLYPHS, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { useMagnetic } from "@/lib/useMagnetic";
import { Reserve } from "@/components/ui/Reserve";
import { Scanline } from "./Scanline";

type Rect = [x: number, y: number, w: number, h: number];

/** Wireframe de cada print (em % da área da imagem), desenhado pelo @architect. */
const WIREFRAMES: Record<string, Rect[]> = {
  synapse: [
    [2, 1.5, 96, 7],
    [2, 26, 42, 28],
    [2, 56, 43, 13],
    [2, 74, 24, 7],
    [27, 74, 13, 7],
    [49, 33, 43, 43],
  ],
  aineedhealth: [
    [1, 1, 98, 6.5],
    [1, 23, 23, 9],
    [3, 40, 33, 15],
    [3, 56, 13, 6],
    [1, 70, 54, 9],
    [62, 22, 24, 53],
    [59, 81, 39, 9],
  ],
};

const pad = (n: number) => String(n).padStart(2, "0");
const host = (url: string) => new URL(url).host;

/**
 * Projetos em destaque, em pilha: cada card fica preso no topo e o próximo
 * sobe por cima (o anterior encolhe e escurece). Cada card é montado pelos
 * agentes conforme a rolagem: wireframe → print → título → tags.
 */
export function Projects() {
  const root = useRef<HTMLElement>(null);
  const { eyebrow, items, ctaLive, ctaCase } = home.featured;
  const list = items
    .map((it) => ({ ...it, project: getProject(it.slug) }))
    .filter((it): it is typeof it & { project: Project } => Boolean(it.project));

  useMagnetic(root);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) {
        gsap.set(q("[data-wire], [data-scanline], [data-agent-chip]"), { autoAlpha: 0 });
        return;
      }

      // Título da seção.
      gsap.from(q("[data-eyebrow]"), {
        scrollTrigger: { trigger: root.current, start: "top 85%" },
        autoAlpha: 0,
        y: 8,
        duration: 0.8,
        ease: EASE.out,
      });

      const markers = q<HTMLElement>("[data-marker]");
      const cards = q<HTMLElement>("[data-project]");

      cards.forEach((card, i) => {
        const { navLabel, slug } = list[i].project;
        const c = gsap.utils.selector(card);
        const title = c<HTMLElement>("[data-title]")[0];
        title.textContent = "";

        gsap.set(c("[data-wire-rect]"), { scale: 0, transformOrigin: "0% 0%" });
        gsap.set(c("[data-wire-tag]"), { autoAlpha: 0 });
        gsap.set(c("[data-shot]"), { clipPath: "inset(0% 0% 100% 0%)" });
        gsap.set(c("[data-scanline]"), { yPercent: 0, autoAlpha: 0 });
        gsap.set(c("[data-fade]"), { autoAlpha: 0, y: 16 });
        gsap.set(c("[data-tag]"), { autoAlpha: 0, y: 8 });

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: markers[i],
            // Começa quando o card entra e termina com ele já preso no topo
            // (o espaço extra embaixo de cada card dá esse tempo).
            start: "top 75%",
            end: () => (window.innerWidth < 768 ? "top 10%" : "top -25%"),
            scrub: 0.4,
            invalidateOnRefresh: true,
          },
        });
        const log = (...args: Parameters<typeof agentLog>) => () => {
          if ((tl.scrollTrigger?.direction ?? 1) === 1) agentLog(...args);
        };
        const rects = c("[data-wire-rect]");

        // 1. @architect: wireframe.
        tl.to(c("[data-wire-tag]"), { autoAlpha: 1, duration: 0.05 }, 0)
          .to(rects, { scale: 1, duration: 0.2, stagger: 0.035, ease: "power2.out" }, 0)
          .call(log("architect", `wireframe ${slug} · ${rects.length} blocos`, `proj-wire-${slug}`), [], 0.2);

        // 2. @copy: título e textos.
        tl.to(title, { scrambleText: { text: navLabel, chars: GLYPHS }, duration: 0.3 }, 0.15)
          .to(c("[data-fade]"), { autoAlpha: 1, y: 0, duration: 0.2, stagger: 0.05, ease: "power2.out" }, 0.25)
          .call(log("copy", `título "${navLabel}" decodificado`, `proj-copy-${slug}`), [], 0.45);

        // 3. @designer: o print renderiza sobre o wireframe.
        tl.set(c("[data-scanline]"), { autoAlpha: 1 }, 0.4)
          .to(c("[data-shot]"), { clipPath: "inset(0% 0% 0% 0%)", duration: 0.35, ease: "power1.inOut" }, 0.4)
          .to(c("[data-scanline]"), { yPercent: 100, duration: 0.35, ease: "power1.inOut" }, 0.4)
          .to(c("[data-scanline]"), { autoAlpha: 0, duration: 0.05 }, 0.75)
          .to(c("[data-wire]"), { autoAlpha: 0, duration: 0.15 }, 0.7)
          .call(log("designer", `renderizando ${host(list[i].project.ctaHref)}`, `proj-render-${slug}`), [], 0.6);

        // 4. @data: tags e prêmio.
        tl.to(c("[data-tag]"), { autoAlpha: 1, y: 0, duration: 0.12, stagger: 0.03, ease: "power2.out" }, 0.6)
          .to(c("[data-agent-chip]"), { autoAlpha: 0, duration: 0.1 }, 0.9)
          .call(log("data", `stack e prêmio de ${navLabel} verificados`, `proj-data-${slug}`), [], 0.9);
      });

      // Pilha (md+): o card de baixo encolhe e escurece quando o próximo cobre.
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        cards.forEach((card, i) => {
          if (i === 0) return;
          const prev = cards[i - 1];
          gsap
            .timeline({
              defaults: { ease: "none" },
              scrollTrigger: { trigger: markers[i], start: "top bottom", end: "top top", scrub: true },
            })
            .to(prev.querySelector("[data-card-inner]"), { scale: 0.94, transformOrigin: "50% 0%" }, 0)
            .to(prev.querySelector("[data-shade]"), { autoAlpha: 0.6 }, 0);
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="projetos" aria-labelledby="projetos-title" className="relative bg-tinta pb-24 pt-8 md:pb-0">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="mb-10 flex items-baseline justify-between gap-6 md:mb-14">
          <h2
            id="projetos-title"
            data-eyebrow
            className="font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm"
          >
            {eyebrow}
          </h2>
          <span className="font-code text-xs uppercase tracking-[0.18em] text-white/35">({pad(list.length)})</span>
        </div>

        <div>
          {list.map(({ project, award, summary, tags }, i) => (
            <Fragment key={project.slug}>
              <div data-marker aria-hidden className="h-0" />
              <article
                data-project
                aria-labelledby={`proj-${project.slug}`}
                className="mb-12 md:sticky md:mb-[40svh]"
                style={{ top: `calc(8svh + ${i * 18}px)` }}
              >
                <div
                  data-card-inner
                  className="relative grid gap-8 overflow-hidden border border-white/10 bg-[#110e19] p-5 sm:p-8 md:h-[84svh] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 md:p-10"
                >
                  <div data-shade aria-hidden className="pointer-events-none invisible absolute inset-0 z-20 bg-tinta opacity-0" />

                  {/* Informações */}
                  <div className="flex min-w-0 flex-col justify-between gap-8">
                    <div className="flex items-center justify-between font-code text-xs uppercase tracking-[0.14em]">
                      <span className="text-white/35">
                        {pad(i + 1)} / {pad(list.length)}
                      </span>
                      <span data-agent-chip aria-hidden className="rounded-full border border-lima/30 px-2 py-0.5 text-lima/80">
                        @copy
                      </span>
                    </div>

                    <div>
                      <p data-fade className="mb-5 inline-flex items-center gap-2 border border-lima/35 px-3 py-1.5 font-code text-xs uppercase tracking-[0.14em] text-lima sm:text-xs">
                        <span className="size-1.5 rounded-full bg-lima" aria-hidden />
                        {award}
                      </p>
                      <h3 id={`proj-${project.slug}`} className="font-brand text-[clamp(2.75rem,min(6vw,10svh),6.5rem)] font-medium leading-[0.9] tracking-[-0.045em] text-white">
                        <span className="sr-only">{project.navLabel}</span>
                        <Reserve ghost={project.navLabel}>
                          <span data-title aria-hidden>
                            {project.navLabel}
                          </span>
                        </Reserve>
                      </h3>
                      <p data-fade className="mt-4 font-body text-lg text-white/85 sm:text-xl">
                        {project.titleLines.join(" ")}
                      </p>
                      <p data-fade className="mt-3 max-w-[460px] font-body text-sm leading-relaxed text-white/55 sm:text-base">
                        {summary}
                      </p>
                      <ul className="mt-6 flex flex-wrap gap-2" aria-label="Destaques técnicos">
                        {tags.map((t) => (
                          <li
                            key={t}
                            data-tag
                            className="border border-white/12 px-2.5 py-1 font-code text-xs uppercase tracking-[0.12em] text-white/60 sm:text-xs"
                          >
                            {t}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div data-fade className="flex flex-wrap items-center gap-2">
                      <span data-magnetic className="-m-2 inline-block p-2">
                        <a
                          href={project.ctaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-center gap-3 rounded-full bg-roxo py-2 pl-5 pr-2 font-body text-sm font-medium text-white press hover:bg-[#8d47ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
                        >
                          <span data-magnetic-inner>{ctaLive}</span>
                          <span className="grid size-8 place-items-center rounded-full bg-white text-tinta transition-transform duration-200 ease-[var(--ease-reveal)] group-hover:rotate-45">
                            <ArrowUpRight className="size-4" aria-hidden />
                          </span>
                          <span className="sr-only">(abre em nova aba)</span>
                        </a>
                      </span>
                      <span data-magnetic className="inline-block p-2">
                        <Link
                          href={`/projetos/${project.slug}`}
                          className="inline-flex items-center rounded-full border border-white/20 px-5 py-[13px] font-body text-sm font-medium text-white press hover:border-lavanda hover:text-lavanda focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
                        >
                          <span data-magnetic-inner>{ctaCase}</span>
                        </Link>
                      </span>
                    </div>
                  </div>

                  {/* Print numa moldura de navegador */}
                  <div className="order-first flex min-w-0 items-center md:order-none">
                    <div className="w-full overflow-hidden border border-white/10 bg-[#0a0810]">
                      <div className="flex h-8 items-center gap-3 border-b border-white/10 px-3 sm:h-9 sm:px-4" aria-hidden>
                        <span className="flex gap-1.5">
                          <span className="size-2 rounded-full bg-white/15" />
                          <span className="size-2 rounded-full bg-white/15" />
                          <span className="size-2 rounded-full bg-white/15" />
                        </span>
                        <span className="truncate font-code text-xs tracking-[0.06em] text-white/40 sm:text-xs">
                          {host(project.ctaHref)}
                        </span>
                      </div>
                      <div className="relative" style={{ aspectRatio: `${project.image.w} / ${project.image.h}` }}>
                        <div data-shot className="absolute inset-0">
                          <Image
                            src={project.image.src}
                            alt={project.image.alt}
                            fill
                            sizes="(min-width: 768px) 55vw, 100vw"
                            className="object-cover object-top"
                          />
                        </div>
                        <Scanline />
                        <div data-wire aria-hidden className="pointer-events-none absolute inset-0 blueprint-grid">
                          {(WIREFRAMES[project.slug] ?? []).map(([x, y, w, h], k) => (
                            <span
                              key={k}
                              data-wire-rect
                              className="absolute border border-dashed border-lavanda/70 bg-lavanda/[0.03]"
                              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
                            />
                          ))}
                          <span data-wire-tag className="absolute bottom-2 right-3 font-code text-xs uppercase tracking-[0.14em] text-lavanda/80">
                            @architect · wireframe
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
