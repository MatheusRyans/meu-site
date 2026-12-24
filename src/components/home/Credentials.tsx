"use client";

import { useRef } from "react";
import { ArrowUpRight, BadgeCheck } from "lucide-react";
import { home } from "@/content/home";
import { profile } from "@/content/site";
import { agentLog } from "@/lib/agents";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { Courses } from "./Courses";
import { Scanline } from "./Scanline";

/**
 * Certificados como credenciais digitais. Ao rolar, o @data passa um scan
 * lima por cada cartão e o selo de verificado aparece.
 */
export function Credentials() {
  const root = useRef<HTMLElement>(null);
  const { eyebrow, verified, completed, linkLabel } = home.credentials;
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
        opacity: 0,
        y: 8,
        duration: 0.8,
        ease: EASE.out,
      });

      const cards = q<HTMLElement>("[data-cred]");
      gsap.set(cards, { opacity: 0, y: 24 });
      gsap.set(q("[data-scanline]"), { yPercent: 0, autoAlpha: 0 });
      gsap.set(q("[data-check]"), { autoAlpha: 0, scale: 0.5 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: q("[data-cred-grid]")[0], start: "top 80%", end: "bottom 85%", scrub: 0.4 },
      });

      cards.forEach((card, i) => {
        const at = i * 0.08;
        const c = gsap.utils.selector(card);
        const cert = certs[i];
        tl.to(card, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }, at)
          .set(c("[data-scanline]"), { autoAlpha: 1 }, at + 0.08)
          .to(c("[data-scanline]"), { yPercent: 100, duration: 0.22, ease: "power1.inOut" }, at + 0.08)
          .to(c("[data-scanline]"), { autoAlpha: 0, duration: 0.03 }, at + 0.3)
          .to(c("[data-check]"), { autoAlpha: 1, scale: 1, duration: 0.05, ease: "back.out(1.7)" }, at + 0.32)
          .call(
            () => {
              if ((tl.scrollTrigger?.direction ?? 1) === 1)
                agentLog("data", `credencial ${cert.org} · ${cert.title} ${cert.href ? "verificada" : "concluída"}`, `cred-${i}`);
            },
            [],
            at + 0.32,
          );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="certificacoes" aria-labelledby="cred-title" className="relative bg-tinta pb-20 md:pb-40">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <h2 id="cred-title" data-eyebrow className="mb-10 font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm md:mb-14">
          {eyebrow}
        </h2>

        <ul data-cred-grid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {certs.map((c) => (
            <li
              key={c.title}
              data-cred
              className="group relative flex flex-col justify-between gap-5 overflow-hidden border border-white/10 sm:min-h-[250px] bg-[linear-gradient(135deg,rgba(123,47,247,0.10),transparent_45%),rgba(255,255,255,0.02)] p-5"
            >
              <Scanline className="z-10" />
              {/* Brilho holográfico no hover */}
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-y-10 left-0 w-1/3 -translate-x-[150%] rotate-12 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent opacity-0 transition-[translate,opacity] duration-500 ease-[var(--ease-ui)] group-hover:translate-x-[360%] group-hover:opacity-100"
              />

              <div className="flex flex-col items-start gap-2">
                <span className="font-brand text-xl font-medium uppercase tracking-[-0.02em] text-white">{c.org}</span>
                <span
                  className={`flex items-center gap-1.5 font-code text-xs uppercase tracking-[0.1em] ${c.href ? "text-lima" : "text-white/60"}`}
                >
                  {c.href && <BadgeCheck data-check className="size-3.5" aria-hidden />}
                  {c.href ? verified : completed}
                </span>
              </div>

              <div className="mb-auto">
                <h3 className="font-body text-lg leading-snug text-white">{c.title}</h3>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Áreas">
                  {c.tags.map((t) => (
                    <li key={t} className="border border-white/12 px-2 py-0.5 font-code text-xs uppercase tracking-[0.12em] text-white/55">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              {c.href && (
                <a
                  href={c.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-my-3 inline-flex min-h-11 w-fit items-center gap-1.5 font-code text-xs uppercase tracking-[0.14em] text-white/60 transition-colors hover:text-lavanda focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
                >
                  {linkLabel}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                  <span className="sr-only">: {c.title} (abre em nova aba)</span>
                </a>
              )}
            </li>
          ))}
        </ul>

        <Courses />
      </div>
    </section>
  );
}
