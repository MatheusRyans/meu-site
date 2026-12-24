"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { site } from "@/content/site";
import { GithubLogo, LinkedinLogo } from "@/components/ui/BrandIcons";
import { ScrollTrigger, getLenis, gsap, lockScroll, prefersReducedMotion, useGSAP } from "@/lib/motion";

/** Seções com link na nav. */
const SECTIONS = ["projetos", "sobre", "stack", "contato"] as const;
/** Seções que o caminho do prompt reconhece (inclui as que não têm link). */
const SPY = ["projetos", "sobre", "stack", "certificacoes", "contato"] as const;
const SOCIAL = [
  { label: "linkedin", name: "LinkedIn", href: site.linkedin, Logo: LinkedinLogo },
  { label: "github", name: "GitHub", href: site.github, Logo: GithubLogo },
];
const LOWER = "abcdefghijklmnopqrstuvwxyz0123456789";

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Rola até a seção: suave com o Lenis; instantâneo com movimento reduzido. */
function scrollToSection(id: string, immediate = false) {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, immediate ? { immediate: true } : { duration: 1.2, easing: easeInOutCubic });
  else el.scrollIntoView({ behavior: immediate || prefersReducedMotion() ? "auto" : "smooth" });
}

/** Ao passar o mouse, o rótulo decodifica (fonte mono: a largura não muda). */
function decode(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
  const label = e.currentTarget.querySelector<HTMLElement>("[data-label]");
  if (!label?.dataset.text) return;
  gsap.to(label, { duration: 0.35, scrambleText: { text: label.dataset.text, chars: LOWER, speed: 1 }, ease: "none", overwrite: true });
}

/** Moldura fixa do site: a nav. O perfil técnico tem o próprio cabeçalho de terminal. */
export function Frame() {
  const pathname = usePathname();
  if (pathname.startsWith("/perfil-tecnico")) return null;
  return <CommandBar pathname={pathname} />;
}

/**
 * Nav em forma de barra de comando: à esquerda o prompt com o caminho atual
 * (~/home, ~/sobre, ~/projetos/synapse…), à direita as seções como comandos.
 * Some ao rolar para baixo e volta ao subir. No celular, ">_ menu" abre um
 * terminal em tela cheia.
 */
function CommandBar({ pathname }: { pathname: string }) {
  const router = useRouter();
  const bar = useRef<HTMLElement>(null);
  const pathEl = useRef<HTMLSpanElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const firstMenuLink = useRef<HTMLAnchorElement>(null);
  const pending = useRef<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const isHome = pathname === "/";
  const caseSlug = pathname.startsWith("/projetos/") ? pathname.split("/")[2] : null;
  const pathText = isHome ? `~/${active ?? "home"}` : caseSlug ? `~/projetos/${caseSlug}` : `~${pathname}`;

  // Some ao rolar para baixo, volta ao subir. Direto no DOM (sem re-render).
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 4) return;
      const hide = y > lastY && y > 120;
      bar.current?.toggleAttribute("data-hidden", hide);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Seção ativa na home: a que está no meio da tela.
  useGSAP(
    () => {
      if (!isHome) return;
      const compute = () => {
        const mid = window.innerHeight * 0.45;
        let current: string | null = null;
        for (const id of SPY) {
          const r = document.getElementById(id)?.getBoundingClientRect();
          if (r && r.height && r.top <= mid && r.bottom > mid) current = id;
        }
        setActive(current);
      };
      const st = ScrollTrigger.create({ start: 0, end: "max", onUpdate: compute });
      const raf = requestAnimationFrame(compute);
      return () => {
        st.kill();
        cancelAnimationFrame(raf);
      };
    },
    { dependencies: [isHome] },
  );

  // O caminho do prompt decodifica quando muda. Tween fora do contexto do
  // useGSAP: ao desmontar, o texto não é "desfeito" para um valor antigo.
  const prevPath = useRef(pathText);
  useEffect(() => {
    const el = pathEl.current;
    if (!el) return;
    const from = prevPath.current;
    prevPath.current = pathText;
    if (from === pathText || prefersReducedMotion()) {
      el.textContent = pathText;
      return;
    }
    el.textContent = from;
    const tw = gsap.to(el, { duration: 0.4, scrambleText: { text: pathText, chars: LOWER, speed: 1 }, ease: "none" });
    return () => {
      tw.kill();
      el.textContent = pathText;
    };
  }, [pathText]);

  // Link de seção clicado fora da home: vai para a home e rola quando o
  // preloader liberar o scroll.
  useEffect(() => {
    if (!isHome) return;
    // Endereço aberto direto com #seção: a abertura e o pin do hero anulam o
    // salto do navegador, então ele é refeito aqui.
    pending.current ??= SPY.find((id) => window.location.hash === `#${id}`) ?? null;
    if (!pending.current) return;
    const id = pending.current;
    pending.current = null;
    let tries = 0;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      tries++;
      const unlocked = document.documentElement.style.overflow !== "hidden";
      if ((unlocked && document.getElementById(id)) || tries > 40) {
        clearInterval(timer);
        ScrollTrigger.refresh();
        scrollToSection(id, true);
        // O pin do hero é recriado logo depois e muda a altura da página:
        // corrige o salto quando o layout assenta.
        settle = setTimeout(() => {
          ScrollTrigger.refresh();
          scrollToSection(id, true);
        }, 500);
      }
    }, 100);
    return () => {
      clearInterval(timer);
      clearTimeout(settle);
    };
  }, [isHome]);

  // Menu mobile aberto: trava o scroll, foca o primeiro link, Esc fecha.
  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    firstMenuLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const goTo = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (open) {
      // O menu trava o scroll: destrava já, senão o Lenis ignora o scrollTo.
      lockScroll(false);
      setOpen(false);
    }
    if (isHome) scrollToSection(id);
    else {
      pending.current = id;
      router.push("/");
    }
  };

  return (
    <>
      <header
        ref={bar}
        onFocusCapture={() => bar.current?.removeAttribute("data-hidden")}
        className="nav-bar fixed inset-x-0 top-0 z-50 border-b border-white/[0.06] bg-tinta/75 backdrop-blur-md"
      >
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 px-6 font-code sm:px-10 lg:px-16">
          {/* Prompt */}
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
          >
            <span aria-hidden className="cursor-block" />
            <span className="font-medium text-white">dev.ryans</span>
            <span ref={pathEl} aria-hidden className="truncate text-lavanda">
              {pathText}
            </span>
            <span className="sr-only">: início</span>
          </Link>

          {/* Desktop */}
          <nav aria-label="Principal" className="hidden items-center gap-6 text-[12px] tracking-[0.06em] lg:flex xl:gap-8">
            <ul className="flex items-center gap-5 xl:gap-7">
              {SECTIONS.map((id) => {
                const current = isHome && active === id;
                return (
                  <li key={id}>
                    <a
                      href={`/#${id}`}
                      onClick={(e) => goTo(e, id)}
                      onPointerEnter={decode}
                      aria-current={current ? "location" : undefined}
                      className={`group flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima ${current ? "text-lima" : "text-white/55 hover:text-white"}`}
                    >
                      <span aria-hidden className={`transition-opacity duration-200 ${current ? "opacity-100" : "opacity-0"}`}>
                        &gt;
                      </span>
                      <span data-label data-text={id}>
                        {id}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <span aria-hidden className="h-4 w-px bg-white/15" />

            {/* Logos que abrem e formam a palavra. O grupo tem largura fixa
                (cabe uma aberta), então os outros links da nav não se mexem. */}
            <ul className="flex w-[9.5rem] items-center gap-2">
              {SOCIAL.map(({ label, name, href, Logo }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name + " (abre em nova aba)"}
                    onPointerEnter={decode}
                    className="inline-grid h-8 grid-cols-[14px_0fr] items-center rounded-full border border-white/15 px-[9px] text-white/60 transition-[grid-template-columns,border-color,color,scale] duration-200 ease-[var(--ease-ui)] hover:grid-cols-[14px_1fr] hover:border-lavanda/60 hover:text-white hover:duration-300 active:scale-[0.97] focus-visible:grid-cols-[14px_1fr] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
                  >
                    <Logo className="size-[14px]" />
                    <span className="overflow-hidden">
                      <span data-label data-text={label} className="block whitespace-nowrap pl-2">
                        {label}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            <Link
              href="/perfil-tecnico"
              onPointerEnter={decode}
              className="press flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-white hover:border-lima hover:text-lima focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
            >
              <span aria-hidden className="text-lima">
                &gt;_
              </span>
              <span data-label data-text="perfil técnico">
                perfil técnico
              </span>
            </Link>
          </nav>

          {/* Mobile */}
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="nav-terminal"
            className="press flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-[12px] text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima lg:hidden"
          >
            <span aria-hidden className="text-lima">
              &gt;_
            </span>
            menu
          </button>
        </div>
      </header>

      {/* Terminal em tela cheia (mobile) */}
      <div
        id="nav-terminal"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        data-open={open ? "" : undefined}
        className="nav-term fixed inset-0 z-[60] flex flex-col bg-tinta font-code lg:hidden"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] px-6 text-[13px] sm:px-10">
          <span className="flex items-center gap-2.5">
            <span aria-hidden className="cursor-block" />
            <span className="font-medium text-white">dev.ryans</span>
            <span className="text-lavanda">~/menu</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              menuButton.current?.focus();
            }}
            className="press min-h-11 rounded-full border border-white/20 px-4 py-2 text-[12px] text-white/75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
          >
            <span className="text-white/60">[esc]</span> fechar
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-8 overflow-y-auto px-6 py-8 sm:px-10">
          <div>
            <p data-line style={{ "--i": 0 } as React.CSSProperties} className="text-sm text-white/60">
              <span className="text-lavanda">$ </span>ls ~/
            </p>
            <ul className="mt-3">
              {SECTIONS.map((id, i) => (
                <li key={id} data-line style={{ "--i": i + 1 } as React.CSSProperties}>
                  <a
                    ref={i === 0 ? firstMenuLink : undefined}
                    href={`/#${id}`}
                    onClick={(e) => goTo(e, id)}
                    className="flex items-baseline gap-3 py-1.5 text-[2.5rem] font-medium leading-tight tracking-[-0.03em] text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
                  >
                    <span aria-hidden className="text-xl text-roxo">
                      &gt;
                    </span>
                    {id}/
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div data-line style={{ "--i": 5 } as React.CSSProperties}>
            <p className="text-sm text-white/60">
              <span className="text-lavanda">$ </span>open perfil-tecnico
            </p>
            <Link
              href="/perfil-tecnico"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center gap-2 text-2xl text-lima focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
            >
              <span aria-hidden>&gt;_</span> perfil técnico
            </Link>
          </div>

          <div data-line style={{ "--i": 6 } as React.CSSProperties}>
            <p className="text-sm text-white/60">
              <span className="text-lavanda">$ </span>links --social
            </p>
            <ul className="mt-3 flex gap-3">
              {SOCIAL.map(({ label, name, href, Logo }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name + " (abre em nova aba)"}
                    className="press inline-flex items-center gap-2.5 rounded-full border border-white/15 px-4 py-2.5 text-base text-white/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
                  >
                    <Logo className="size-4" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <p data-line style={{ "--i": 7 } as React.CSSProperties} aria-hidden className="mt-auto text-sm">
            <span className="text-lavanda">$ </span>
            <span className="cursor-block" />
          </p>
        </div>
      </div>
    </>
  );
}
