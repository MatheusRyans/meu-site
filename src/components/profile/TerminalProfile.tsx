"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Mail, Power } from "lucide-react";
import { home } from "@/content/home";
import { profile, site } from "@/content/site";
import { GithubLogo, LinkedinLogo } from "@/components/ui/BrandIcons";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima";

/** Painel com cabeçalho de comentário, no tom dos cards da home. */
function Panel({
  id,
  title,
  action,
  className = "",
  children,
}: {
  id: string;
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      data-panel
      aria-labelledby={`panel-${id}`}
      className={
        "relative min-w-0 border border-white/10 bg-[linear-gradient(135deg,rgba(123,47,247,0.08),transparent_40%),rgba(255,255,255,0.02)] " +
        className
      }
    >
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5 sm:px-5">
        <h2 id={`panel-${id}`} className="font-code text-xs uppercase tracking-[0.16em] text-lavanda">
          {"// "}
          {title}
        </h2>
        {action}
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <li className="border border-white/12 px-2 py-0.5 font-code text-xs uppercase tracking-[0.12em] text-white/60">
      {children}
    </li>
  );
}

function Whoami() {
  const [lines, setLines] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const play = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    if (prefersReducedMotion()) {
      setLines(profile.whoami);
      return;
    }
    setLines([]);
    let i = 0;
    timer.current = setInterval(() => {
      i += 1;
      setLines(profile.whoami.slice(0, i));
      if (i >= profile.whoami.length && timer.current) clearInterval(timer.current);
    }, 420);
  }, []);

  useEffect(() => {
    const start = setTimeout(play, 600);
    return () => {
      clearTimeout(start);
      if (timer.current) clearInterval(timer.current);
    };
  }, [play]);

  const action = (
    <div className="flex items-center gap-2 font-code text-xs uppercase tracking-[0.14em] text-white/60">
      <button
        type="button"
        onClick={() => {
          if (timer.current) clearInterval(timer.current);
          setLines([]);
        }}
        className={"press hover:text-white " + focusRing}
      >
        clear
      </button>
      <span aria-hidden>|</span>
      <button type="button" onClick={play} className={"press hover:text-white " + focusRing}>
        replay
      </button>
    </div>
  );

  return (
    <Panel id="whoami" title="whoami" action={action}>
      {/* Altura reservada para as linhas não empurrarem a página enquanto digitam. */}
      <div className="grid font-code text-[12.5px] leading-relaxed [&>*]:[grid-area:1/1]">
        <div aria-hidden className="invisible space-y-1.5">
          {profile.whoami.map((l) => (
            <p key={l}>{l}</p>
          ))}
          <p>_</p>
        </div>
        <div className="space-y-1.5 text-white/75" aria-live="polite">
          {lines.map((l, i) => {
            const tag = l.slice(0, 3);
            return (
              <p key={`${i}-${l}`} className="type-in">
                <span className={tag === "[!]" ? "font-semibold text-lima" : "text-lavanda"}>{tag}</span>
                {l.slice(3)}
              </p>
            );
          })}
          <span className="blink inline-block h-3.5 w-2 translate-y-0.5 bg-lima" aria-hidden />
        </div>
      </div>
    </Panel>
  );
}

export function TerminalProfile() {
  const root = useRef<HTMLElement>(null);
  const [halted, setHalted] = useState(false);
  const restart = useRef<HTMLButtonElement>(null);
  const english = profile.english;

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.from(q("[data-intro]"), { autoAlpha: 0, y: 12, duration: 0.8, ease: EASE.out, stagger: 0.06 });
      gsap.from(q("[data-panel]"), {
        autoAlpha: 0,
        y: 20,
        duration: 0.9,
        ease: EASE.out,
        stagger: 0.07,
        delay: 0.15,
      });
      gsap.from(q("[data-level]"), {
        scaleX: 0,
        transformOrigin: "0 50%",
        duration: 0.6,
        ease: EASE.out,
        stagger: 0.08,
        delay: 0.6,
      });
    },
    { scope: root },
  );

  // Killswitch: qualquer tecla religa o terminal.
  useEffect(() => {
    if (!halted) return;
    restart.current?.focus();
    const onKey = () => setHalted(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [halted]);

  return (
    <main
      ref={root}
      className="relative min-h-screen bg-tinta px-5 pb-20 pt-5 text-white sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-[1280px]">
        {/* Barra de comando da página */}
        <div data-intro className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 font-code text-xs">
          <p className="truncate text-white/60">
            <span className="text-lima">▮</span> dev.ryans <span className="text-lavanda">~/{profile.indexName}</span>
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className={
                "press inline-flex h-8 items-center gap-1.5 border border-white/15 px-3 uppercase tracking-[0.14em] text-white/70 hover:border-lavanda hover:text-white " +
                focusRing
              }
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              portfólio
            </Link>
            <button
              type="button"
              onClick={() => setHalted(true)}
              className={
                "press inline-flex h-8 items-center gap-1.5 border border-[#e97063]/40 px-3 uppercase tracking-[0.14em] text-[#e97063] hover:border-[#e97063] hover:bg-[#e97063]/10 " +
                focusRing
              }
            >
              <Power className="size-3.5" aria-hidden />
              <span className="hidden sm:inline">killswitch</span>
              <span className="sr-only sm:hidden">Killswitch</span>
            </button>
          </div>
        </div>

        {/* Identidade */}
        <header className="grid gap-6 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p data-intro className="font-code text-xs tracking-[0.08em] text-lavanda sm:text-sm">
              $ cat ficha-tecnica.md
            </p>
            <h1
              data-intro
              className="mt-4 font-brand text-[clamp(2.75rem,8vw,6.5rem)] font-medium uppercase leading-[0.9] tracking-[-0.04em]"
            >
              {site.nome}
            </h1>
            <p data-intro className="mt-4 font-code text-sm uppercase tracking-[0.14em] text-lima">
              {profile.role}
            </p>
            <p data-intro className="mt-4 max-w-[58ch] font-body text-base leading-relaxed text-white/70 md:text-lg">
              {profile.summary}
            </p>
          </div>

          <ul data-intro className="flex flex-wrap gap-2" aria-label="Contato">
            <li>
              <a
                href={`mailto:${site.email}`}
                className={
                  "press inline-flex h-9 items-center gap-2 border border-white/15 px-3 font-code text-xs tracking-[0.06em] text-white/80 hover:border-lima hover:text-white " +
                  focusRing
                }
              >
                <Mail className="size-3.5" aria-hidden />
                {site.email}
              </a>
            </li>
            <li>
              <a
                href={site.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn (abre em nova aba)"
                className={
                  "press inline-flex h-9 items-center gap-2 border border-white/15 px-3 font-code text-xs uppercase tracking-[0.14em] text-white/80 hover:border-lima hover:text-white " +
                  focusRing
                }
              >
                <LinkedinLogo className="size-3.5" />
                linkedin
              </a>
            </li>
            <li>
              <a
                href={site.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub (abre em nova aba)"
                className={
                  "press inline-flex h-9 items-center gap-2 border border-white/15 px-3 font-code text-xs uppercase tracking-[0.14em] text-white/80 hover:border-lima hover:text-white " +
                  focusRing
                }
              >
                <GithubLogo className="size-3.5" />
                github
              </a>
            </li>
          </ul>
        </header>

        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Coluna esquerda */}
          <div className="flex min-w-0 flex-col gap-4">
            <Panel id="id" title="id">
              <dl className="grid gap-3">
                {profile.stats.map((s) => (
                  <div key={s.label} className="grid grid-cols-[104px_minmax(0,1fr)] items-baseline gap-3">
                    <dt className="font-code text-xs uppercase tracking-[0.16em] text-white/60">{s.label}</dt>
                    <dd className="font-body text-sm text-white">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </Panel>

            {english && (
              <Panel id="english" title="english">
                <div className="flex gap-1.5" role="img" aria-label={`Inglês: ${english.levels[english.current]}`}>
                  {english.levels.map((l, i) => (
                    <span
                      key={l}
                      data-level
                      className={"h-2 flex-1 " + (i <= english.current ? "bg-lima" : "bg-white/10")}
                    />
                  ))}
                </div>
                <p aria-hidden className="mt-2 font-code text-xs uppercase tracking-[0.12em] text-lima">
                  {english.levels[english.current]}
                </p>
              </Panel>
            )}

            <Panel id="formacao" title="formação">
              <ol className="relative space-y-5 border-l border-white/10 pl-5">
                {profile.education.map((e, i) => (
                  <li key={e.course} className="relative">
                    <span
                      aria-hidden
                      className={
                        "absolute -left-[25px] top-1.5 size-2 rounded-full " +
                        (i === 0 ? "bg-lima shadow-[0_0_10px_rgba(200,255,46,0.6)]" : "bg-lavanda/60")
                      }
                    />
                    <p className="font-code text-xs uppercase tracking-[0.14em] text-white/60">{e.period}</p>
                    <p className="mt-1 font-body text-[15px] leading-snug text-white">{e.course}</p>
                    {(e.school || e.note) && (
                      <p className="mt-0.5 font-code text-xs text-white/55">
                        {[e.school, e.note].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </Panel>

            <Panel id="certs" title="certificados">
              <ul className="space-y-3">
                {profile.certifications.map((c) => {
                  const text = (
                    <span>
                      <span className="block font-code text-xs uppercase tracking-[0.14em] text-white/60">{c.org}</span>
                      <span className="mt-0.5 block font-body text-sm text-white transition-colors group-hover:text-lavanda">
                        {c.title}
                      </span>
                    </span>
                  );
                  return (
                    <li key={c.title}>
                      {c.href ? (
                        <a
                          href={c.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={"group flex items-start justify-between gap-3 " + focusRing}
                        >
                          {text}
                          <BadgeCheck className="mt-1 size-3.5 shrink-0 text-lima" aria-hidden />
                          <span className="sr-only">(certificado em {c.period}, abre em nova aba)</span>
                        </a>
                      ) : (
                        text
                      )}
                    </li>
                  );
                })}
              </ul>
            </Panel>
          </div>

          {/* Coluna direita */}
          <div className="flex min-w-0 flex-col gap-4">
            <Whoami />

            <Panel id="stack" title="stack">
              <ul className="divide-y divide-white/10">
                {home.stack.layers.map((layer, i) => (
                  <li key={layer.name} className="grid gap-2 py-3 first:pt-0 last:pb-0 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6">
                    <div>
                      <p className="font-code text-xs uppercase tracking-[0.16em] text-white/60">
                        {String(i + 1).padStart(2, "0")}
                      </p>
                      <p className="font-body text-[15px] text-white">{layer.name}</p>
                      <p className="mt-0.5 font-body text-xs leading-snug text-white/60">{layer.role}</p>
                    </div>
                    <ul className="flex flex-wrap content-start gap-1.5" aria-label={layer.name}>
                      {layer.modules.map((m) => (
                        <Tag key={m}>{m}</Tag>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel id="experiencia" title="experiência">
              {profile.experience.map((e) => (
                <article key={e.company + e.role}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="font-body text-lg text-white">{e.role}</h3>
                    <p className="font-code text-xs uppercase tracking-[0.14em] text-lima">{e.period}</p>
                  </div>
                  <p className="mt-1 font-code text-xs text-lavanda">
                    {e.company} · <span className="text-white/55">{e.org}</span>
                  </p>
                  <p className="mt-3 max-w-[70ch] font-body text-sm leading-relaxed text-white/70">{e.summary}</p>
                </article>
              ))}
            </Panel>

            <Panel id="projetos" title="projetos">
              <ul className="grid gap-3 md:grid-cols-3">
                {profile.projects.map((p) => (
                  <li key={p.slug} className="min-w-0">
                    <Link
                      href={`/projetos/${p.slug}`}
                      className={
                        "group flex h-full flex-col border border-white/10 p-4 transition-colors duration-200 hover:border-lavanda/60 hover:bg-white/[0.03] " +
                        focusRing
                      }
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="font-brand text-xl font-medium uppercase tracking-[-0.02em] text-white">
                          {p.name}
                        </span>
                        <ArrowUpRight
                          className="size-4 shrink-0 text-white/60 transition-[translate,color] duration-200 ease-[var(--ease-ui)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lavanda"
                          aria-hidden
                        />
                      </span>
                      <span className="mt-2 font-code text-xs uppercase tracking-[0.14em] text-lima">
                        {p.highlight}
                      </span>
                      <span className="mt-0.5 font-code text-xs uppercase tracking-[0.12em] text-white/60">
                        {p.context}
                      </span>
                      <span className="mt-3 flex-1 font-body text-[13px] leading-relaxed text-white/65">{p.summary}</span>
                      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tecnologias">
                        {p.tags.map((t) => (
                          <Tag key={t}>{t}</Tag>
                        ))}
                      </ul>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </div>

      {/* Killswitch: "desliga" o terminal; qualquer tecla ou o botão religa. */}
      {halted && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Sistema desligado"
          className="halt-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-black text-center"
        >
          <p className="font-code text-xs uppercase tracking-[0.3em] text-[#e97063]">▌ sistema desligado</p>
          <button
            ref={restart}
            type="button"
            onClick={() => setHalted(false)}
            className={
              "press inline-flex h-9 items-center border border-lima/50 px-4 font-code text-xs uppercase tracking-[0.16em] text-lima hover:bg-lima hover:text-tinta " +
              focusRing
            }
          >
            religar
          </button>
          <p className="font-code text-xs uppercase tracking-[0.16em] text-white/60">ou aperte qualquer tecla</p>
        </div>
      )}
    </main>
  );
}
