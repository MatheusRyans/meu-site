"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { home } from "@/content/home";
import { site } from "@/content/site";
import { agentLog, markSiteAssembled } from "@/lib/agents";
import { EASE, ScrollTrigger, SplitText, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { useMagnetic } from "@/lib/useMagnetic";
import { Reserve } from "@/components/ui/Reserve";

/**
 * Fechamento: chamada grande, e-mail copiável, LinkedIn/GitHub e um terminal
 * "agente online" (o chat com modelo gratuito entra numa rodada própria).
 * No rodapé, o @architect registra que o site terminou de ser montado.
 */
export function Contact() {
  const root = useRef<HTMLElement>(null);
  const c = home.contact;
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useMagnetic(root);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      // Cliques seguidos reiniciam o tempo em vez de reverter antes da hora.
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const done = () => {
        agentLog("architect", "deploy concluído · site montado 100%", "site-done");
        markSiteAssembled();
      };
      if (prefersReducedMotion()) {
        const st = ScrollTrigger.create({ trigger: q("[data-footer]")[0], start: "top 95%", onEnter: done });
        return () => st.kill();
      }

      const split = SplitText.create(q("[data-contact-title]"), { type: "lines", mask: "lines", linesClass: "split-line" });
      gsap.from(split.lines, {
        scrollTrigger: { trigger: q("[data-contact-title]")[0], start: "top 80%" },
        yPercent: 130,
        duration: 1.2,
        stagger: 0.09,
        ease: EASE.out,
      });
      gsap.from(q("[data-contact-fade]"), {
        scrollTrigger: { trigger: q("[data-contact-title]")[0], start: "top 70%" },
        autoAlpha: 0,
        y: 20,
        duration: 1,
        stagger: 0.08,
        delay: 0.3,
        ease: EASE.out,
      });

      // Terminal: as linhas aparecem como se estivessem sendo digitadas.
      const lines = q<HTMLElement>("[data-term-line]");
      const texts = c.terminal.map((l) => l.text);
      lines.forEach((el) => (el.textContent = ""));
      const term = gsap.timeline({ scrollTrigger: { trigger: q("[data-terminal]")[0], start: "top 85%" } });
      lines.forEach((el, i) => {
        const obj = { n: 0 };
        term.to(obj, {
          n: texts[i].length,
          duration: Math.max(0.3, texts[i].length * 0.022),
          ease: `steps(${texts[i].length})`,
          onUpdate: () => (el.textContent = texts[i].slice(0, Math.round(obj.n))),
        }, i === 0 ? 0.2 : "+=0.25");
      });

      gsap.from(q("[data-footer]"), {
        scrollTrigger: { trigger: q("[data-footer]")[0], start: "top 95%", onEnter: done },
        autoAlpha: 0,
        duration: 0.8,
      });
      // Site montado: o log dos agentes sai de cena para liberar o rodapé.
      const hideLog = ScrollTrigger.create({
        trigger: q("[data-footer]")[0],
        start: "top bottom",
        onToggle: (self) => document.documentElement.toggleAttribute("data-agents-done", self.isActive),
      });

      return () => {
        split.revert();
        hideLog.kill();
        document.documentElement.removeAttribute("data-agents-done");
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="contato" aria-labelledby="contact-title" className="relative overflow-hidden bg-tinta pt-28 md:pt-40">
      {/* Brilho violeta de fundo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(ellipse_60%_60%_at_50%_100%,rgba(123,47,247,0.28),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <p className="mb-6 font-code text-xs uppercase tracking-[0.18em] text-lavanda sm:text-sm">{c.eyebrow}</p>
        <h2
          id="contact-title"
          data-contact-title
          className="max-w-[1150px] font-brand text-[clamp(2.4rem,5.6vw,5.6rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white"
        >
          {c.titleStart}{" "}
          <span className="bg-gradient-to-r from-roxo to-lavanda bg-clip-text text-transparent">{c.titleAccent}</span> {c.titleEnd}
        </h2>
        <p data-contact-fade className="mt-6 max-w-[520px] font-body text-lg text-white/60">
          {c.subtitle}
        </p>

        <div className="mt-12 grid gap-10 md:mt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
          {/* E-mail + redes */}
          <div data-contact-fade>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${site.email}`}
                className="break-all font-brand text-[clamp(1.4rem,3vw,2.6rem)] font-medium tracking-[-0.03em] text-white underline decoration-white/20 decoration-1 underline-offset-[10px] transition-colors hover:text-lavanda hover:decoration-lavanda focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
              >
                {site.email}
              </a>
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 font-code text-xs uppercase tracking-[0.14em] text-white/75 press hover:border-lima hover:text-lima focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
              >
                {/* Troca de ícone com blur: lê como uma transformação, não duas peças. */}
                <span aria-hidden className="grid size-3.5 [&>svg]:col-start-1 [&>svg]:row-start-1 [&>svg]:size-3.5 [&>svg]:transition-[opacity,scale,filter] [&>svg]:duration-200 [&>svg]:ease-[var(--ease-ui)]">
                  <Copy className={copied ? "scale-75 opacity-0 blur-[2px]" : undefined} />
                  <Check className={copied ? undefined : "scale-75 opacity-0 blur-[2px]"} />
                </span>
                <span aria-live="polite">{copied ? c.copied : c.copyLabel}</span>
              </button>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {[
                { label: "LinkedIn", href: site.linkedin },
                { label: "GitHub", href: site.github },
              ].map((l) => (
                <span key={l.label} data-magnetic className="inline-block p-2 first:-ml-2">
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-roxo px-6 py-3.5 font-body text-sm font-medium text-white press hover:bg-[#8d47ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
                  >
                    <span data-magnetic-inner className="inline-flex items-center gap-2">
                      {l.label}
                      <ArrowUpRight className="size-4" aria-hidden />
                    </span>
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                </span>
              ))}
            </div>
          </div>

          {/* Terminal do agente */}
          <div data-terminal data-contact-fade className="border border-white/10 bg-[#0a0810]/90 backdrop-blur-sm">
            <div className="flex h-9 items-center justify-between border-b border-white/10 px-4" aria-hidden>
              <span className="flex gap-1.5">
                <span className="size-2 rounded-full bg-white/15" />
                <span className="size-2 rounded-full bg-white/15" />
                <span className="size-2 rounded-full bg-white/15" />
              </span>
              <span className="flex items-center gap-2 font-code text-xs uppercase tracking-[0.14em] text-lima">
                <span className="size-1.5 animate-pulse rounded-full bg-lima" />
                agent online
              </span>
            </div>
            <div className="space-y-2 p-5 font-code text-xs leading-relaxed sm:text-sm">
              {c.terminal.map((line, i) => (
                <p key={i} className={line.prompt ? "text-white" : "text-white/55"}>
                  <Reserve
                    ghost={
                      <>
                        {line.prompt && "$ "}
                        {line.text}
                      </>
                    }
                  >
                    <span>
                      {line.prompt && <span className="text-roxo">$ </span>}
                      <span data-term-line>{line.text}</span>
                    </span>
                  </Reserve>
                </p>
              ))}
              <p aria-hidden>
                <span className="text-roxo">$ </span>
                <span className="cursor-block" />
              </p>
            </div>
          </div>
        </div>

        <footer
          data-footer
          className="mt-28 flex flex-col gap-4 border-t border-white/10 pb-16 pt-8 font-code text-xs uppercase tracking-[0.14em] text-white/40 md:mt-40 md:flex-row md:items-center md:justify-between"
        >
          <span>© 2026 {site.nome} · dev.ryans · Salvador, BA</span>
          <span className="text-white/30">{c.footerBuilt}</span>
        </footer>
      </div>
    </section>
  );
}
