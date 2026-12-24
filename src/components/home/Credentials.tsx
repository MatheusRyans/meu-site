"use client";

import { useRef } from "react";
import { ArrowUpRight, BadgeCheck } from "lucide-react";
import { home } from "@/content/home";
import { profile } from "@/content/site";
import { agentLog } from "@/lib/agents";
import { EASE, GLYPHS, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { Scanline } from "./Scanline";

/**
 * Certificações como credenciais digitais. Ao rolar, o @data passa um scan
 * lima por cada cartão e o status muda de "VERIFICANDO…" para "VERIFICADO".
 */
export function Credentials() {
  const root = useRef<HTMLElement>(null);
  const { eyebrow, verifying, verified, linkLabel } = home.credentials;
  const certs = profile.certifications;

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) {
        gsap.set(q("[data-scanline]"), { autoAlpha: 0 });
        return;
      }

      gsap.from(q("[data-eyebrow]"), {
        scrollTrigger: { trigger: root.current, start: "top 85%" },
        autoAlpha: 0,
        y: 8,
        duration: 0.8,
        ease: EASE.out,
      });

      const cards = q<HTMLElement>("[data-cred]");
      gsap.set(cards, { autoAlpha: 0, y: 24 });
      gsap.set(q("[data-scanline]"), { yPercent: 0, autoAlpha: 0 });
      gsap.set(q("[data-check]"), { autoAlpha: 0, scale: 0.5 });
      q<HTMLElement>("[data-status]").forEach((el) => (el.textContent = verifying));

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: q("[data-cred-grid]")[0], start: "top 80%", end: "bottom 60%", scrub: 0.4 },
      });

      cards.forEach((card, i) => {
        const at = i * 0.18;
        const c = gsap.utils.selector(card);
        const cert = certs[i];
        tl.to(card, { autoAlpha: 1, y: 0, duration: 0.12, ease: "power2.out" }, at)
          .set(c("[data-scanline]"), { autoAlpha: 1 }, at + 0.08)
          .to(c("[data-scanline]"), { yPercent: 100, duration: 0.22, ease: "power1.inOut" }, at + 0.08)
          .to(c("[data-scanline]"), { autoAlpha: 0, duration: 0.03 }, at + 0.3)
          .to(c("[data-status]"), { scrambleText: { text: verified, chars: GLYPHS }, duration: 0.1 }, at + 0.26)
          .to(c("[data-check]"), { autoAlpha: 1, scale: 1, duration: 0.05, ease: "back.out(1.7)" }, at + 0.32)
          .call(
            () => {
              if ((tl.scrollTrigger?.direction ?? 1) === 1)
                agentLog("data", `credencial ${cert.org} · ${cert.title} verificada`, `cred-${i}`);
            },
            [],
            at + 0.32,
          );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="certificacoes" aria-labelledby="cred-title" className="relative bg-tinta pb-28 md:pb-40">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <h2 id="cred-title" data-eyebrow className="mb-10 font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm md:mb-14">
          {eyebrow}
        </h2>

        <ul data-cred-grid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {certs.map((c) => (
            <li
              key={c.href}
              data-cred
              className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden border border-white/10 bg-[linear-gradient(135deg,rgba(123,47,247,0.10),transparent_45%),rgba(255,255,255,0.02)] p-6"
            >
              <Scanline className="z-10" />
              {/* Brilho holográfico no hover */}
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-y-10 left-0 w-1/3 -translate-x-[150%] rotate-12 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent opacity-0 transition-[translate,opacity] duration-500 ease-[var(--ease-ui)] group-hover:translate-x-[360%] group-hover:opacity-100"
              />

              <div className="flex items-start justify-between gap-4">
                <span className="font-brand text-2xl font-medium uppercase tracking-[-0.02em] text-white">{c.org}</span>
                <span className="flex items-center gap-1.5 font-code text-xs uppercase tracking-[0.14em] text-lima">
                  <BadgeCheck data-check className="size-3.5" aria-hidden />
                  <span data-status aria-hidden>
                    {verified}
                  </span>
                  <span className="sr-only">Credencial verificada no Credly</span>
                </span>
              </div>

              <div>
                <h3 className="font-body text-xl leading-snug text-white">{c.title}</h3>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Áreas">
                  {c.tags.map((t) => (
                    <li key={t} className="border border-white/12 px-2 py-0.5 font-code text-xs uppercase tracking-[0.12em] text-white/55">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex w-fit items-center gap-1.5 font-code text-xs uppercase tracking-[0.14em] text-white/60 transition-colors hover:text-lavanda focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
              >
                {linkLabel}
                <ArrowUpRight className="size-3.5" aria-hidden />
                <span className="sr-only">: {c.title} (abre em nova aba)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
