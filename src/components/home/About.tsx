"use client";

import { useRef } from "react";
import Image from "next/image";
import { home } from "@/content/home";
import { agentLog } from "@/lib/agents";
import { EASE, GLYPHS, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { Reserve } from "@/components/ui/Reserve";
import { Scanline } from "./Scanline";

/** Hash curto e estável (decorativo), no formato de um commit. */
function shortHash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

/**
 * Sobre + trajetória.
 * 1. Manifesto gigante: cada palavra acende conforme a rolagem (@copy).
 * 2. Foto do evento, renderizada pelo @designer com a linha lima.
 * 3. Trajetória como git log: a branch lima se desenha e cada commit é
 *    escrito ao passar (hash e mensagem decodificam).
 */
export function About() {
  const root = useRef<HTMLElement>(null);
  const { eyebrow, manifesto, photo, logTitle, commits } = home.about;
  const wordCount = manifesto.reduce((n, s) => n + s.text.split(" ").length, 0);
  const rows = commits.map((c) => ({ ...c, hash: shortHash(c.type + c.message) }));

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) {
        gsap.set(q("[data-agent-chip], [data-scanline]"), { autoAlpha: 0 });
        return;
      }

      const once = (tl: gsap.core.Timeline, ...args: Parameters<typeof agentLog>) => () => {
        if ((tl.scrollTrigger?.direction ?? 1) === 1) agentLog(...args);
      };

      // 1. Manifesto.
      gsap.from(q("[data-eyebrow]"), {
        scrollTrigger: { trigger: q("[data-manifesto]")[0], start: "top 85%" },
        autoAlpha: 0,
        y: 8,
        duration: 0.8,
        ease: EASE.out,
      });
      const words = q("[data-word]");
      gsap.set(words, { opacity: 0.12 });
      const man = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: q("[data-manifesto]")[0], start: "top 75%", end: "bottom 40%", scrub: 0.4 },
      });
      man.to(words, { opacity: 1, duration: 0.25, stagger: 0.75 / words.length }, 0);
      man.call(once(man, "copy", `manifesto · ${wordCount} palavras acesas`, "about-manifesto"), [], 0.98);

      // 2. Foto.
      gsap.set(q("[data-photo]"), { clipPath: "inset(0% 0% 100% 0%)" });
      gsap.set(q("[data-photo] ~ [data-scanline]"), { yPercent: 0, autoAlpha: 0 });
      gsap.set(q("[data-photo-hud]"), { autoAlpha: 0 });
      const pic = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: q("[data-photo-wrap]")[0], start: "top 80%", end: "top 25%", scrub: 0.4 },
      });
      pic
        .set(q("[data-photo] ~ [data-scanline]"), { autoAlpha: 1 }, 0)
        .to(q("[data-photo]"), { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: "power1.inOut" }, 0)
        .to(q("[data-photo] ~ [data-scanline]"), { yPercent: 100, duration: 0.8, ease: "power1.inOut" }, 0)
        .to(q("[data-photo] ~ [data-scanline]"), { autoAlpha: 0, duration: 0.05 }, 0.8)
        .to(q("[data-photo-hud]"), { autoAlpha: 1, duration: 0.15, stagger: 0.05 }, 0.75)
        .call(once(pic, "designer", "foto do evento renderizada", "about-photo"), [], 0.6);

      // 3. Git log.
      const commitEls = q<HTMLElement>("[data-commit]");
      gsap.set(q("[data-branch]"), { scaleY: 0, transformOrigin: "50% 0%" });
      gsap.set(q("[data-node]"), { scale: 0.5, autoAlpha: 0 });
      gsap.set(q("[data-commit-body]"), { autoAlpha: 0, x: -10 });
      const msgs = q<HTMLElement>("[data-msg]");
      msgs.forEach((el) => (el.textContent = ""));

      const log = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: q("[data-gitlog]")[0], start: "top 70%", end: "bottom 60%", scrub: 0.4 },
      });
      log.call(once(log, "architect", logTitle, "about-log-start"), [], 0.01);
      log.to(q("[data-branch]"), { scaleY: 1, duration: 1 }, 0);
      commitEls.forEach((el, i) => {
        const at = (i / commitEls.length) * 0.92;
        const c = gsap.utils.selector(el);
        log
          .to(c("[data-node]"), { scale: 1, autoAlpha: 1, duration: 0.05, ease: "back.out(1.7)" }, at)
          .to(c("[data-commit-body]"), { autoAlpha: 1, x: 0, duration: 0.06 }, at)
          .to(c("[data-hash]"), { scrambleText: { text: rows[i].hash, chars: "0123456789abcdef" }, duration: 0.08 }, at)
          .to(msgs[i], { scrambleText: { text: msgs[i].dataset.text ?? "", chars: GLYPHS }, duration: 0.1 }, at + 0.02);
      });
      log.call(once(log, "copy", `trajetória escrita · ${commitEls.length} commits`, "about-log-end"), [], 0.98);
    },
    { scope: root },
  );

  let wordIndex = 0;

  return (
    <section ref={root} id="sobre" aria-labelledby="sobre-title" className="relative bg-tinta py-28 md:py-40">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        {/* Manifesto */}
        <div data-manifesto>
          <div className="mb-8 flex items-center justify-between gap-6 md:mb-12">
            <h2 id="sobre-title" data-eyebrow className="font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm">
              {eyebrow}
            </h2>
            <span data-agent-chip aria-hidden className="rounded-full border border-lima/30 px-2 py-0.5 font-code text-xs uppercase tracking-[0.14em] text-lima/80">
              @copy · manifesto
            </span>
          </div>
          <p className="max-w-[1180px] font-brand text-[clamp(2rem,4.6vw,4.6rem)] font-medium leading-[1.06] tracking-[-0.035em] text-white">
            {manifesto.map((seg, s) => (
              <span key={s} className={"accent" in seg && seg.accent ? "text-lavanda" : undefined}>
                {seg.text.split(" ").map((w) => {
                  const k = wordIndex++;
                  return (
                    <span key={k} data-word className="inline-block">
                      {w}
                      {" "}
                    </span>
                  );
                })}
              </span>
            ))}
          </p>
        </div>

        {/* Foto + trajetória */}
        <div className="mt-24 grid gap-14 md:mt-36 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16 lg:gap-24">
          <figure data-photo-wrap className="md:sticky md:top-[12svh] md:self-start">
            <div className="relative overflow-hidden border border-white/10">
              <div data-photo className="relative" style={{ aspectRatio: `${photo.w} / ${photo.h}` }}>
                <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
              </div>
              <Scanline />
              {/* HUD sobre a foto */}
              <div aria-hidden className="pointer-events-none absolute inset-3 font-code text-xs uppercase tracking-[0.14em] text-lima">
                {["left-0 top-0 border-l border-t", "right-0 top-0 border-r border-t", "bottom-0 left-0 border-b border-l", "bottom-0 right-0 border-b border-r"].map((p) => (
                  <span key={p} data-photo-hud className={`absolute size-4 border-lima/70 ${p}`} />
                ))}
                <span data-photo-hud className="absolute left-3 top-3 bg-tinta/60 px-1.5 py-0.5 backdrop-blur-sm">
                  REC · 12°58′S 38°30′W
                </span>
              </div>
            </div>
            <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-code text-xs uppercase tracking-[0.14em]">
              <span className="text-white/75">{photo.caption}</span>
              <span className="text-white/40">{photo.place}</span>
            </figcaption>
          </figure>

          <div data-gitlog>
            <p className="mb-8 font-code text-xs text-white/40 sm:text-sm">
              <span className="text-roxo">$ </span>
              {logTitle}
            </p>
            <ol className="relative">
              <span data-branch aria-hidden className="absolute bottom-3 left-[7px] top-3 w-px bg-lima/60" />
              {rows.map((c, i) => (
                <li key={c.hash} data-commit className="relative grid grid-cols-[15px_minmax(0,1fr)] gap-5 pb-9 last:pb-0 sm:gap-7">
                  <span
                    data-node
                    aria-hidden
                    className={`relative z-10 mt-1.5 size-[15px] rounded-full border-2 border-lima ${i === rows.length - 1 ? "bg-lima shadow-[0_0_12px_2px_rgba(200,255,46,0.5)]" : "bg-tinta"}`}
                  />
                  <div data-commit-body className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-code text-xs tracking-[0.06em] sm:text-xs">
                      <span data-hash aria-hidden className="text-lavanda">
                        {c.hash}
                      </span>
                      {c.date && <span className="uppercase text-white/45">{c.date}</span>}
                      {i === rows.length - 1 && (
                        <span aria-hidden className="rounded-full border border-lima/40 px-2 py-px text-xs uppercase text-lima">
                          HEAD → main
                        </span>
                      )}
                    </p>
                    <p className="mt-2 font-body text-base text-white sm:text-lg">
                      <Reserve
                        ghost={
                          <>
                            <span className="font-code text-sm sm:text-base">{c.type}: </span>
                            {c.message}
                          </>
                        }
                      >
                        <span>
                          <span className="font-code text-sm text-roxo sm:text-base">{c.type}: </span>
                          <span className="sr-only">{c.message}</span>
                          <span data-msg data-text={c.message} aria-hidden>
                            {c.message}
                          </span>
                        </span>
                      </Reserve>
                    </p>
                    {"detail" in c && c.detail && <p className="mt-1 font-body text-sm text-white/45">{c.detail}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
