"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { site, projects } from "@/content/site";
import { cn, resolveHref } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  ...projects.map((p) => ({ href: `/projetos/${p.slug}`, label: p.navLabel })),
];

/**
 * Moldura fixa do site (header + dica inferior).
 * Na home, `mix-blend-difference` inverte o texto sobre os cards claros.
 * Nas páginas que rolam, o header tem fundo próprio para não se misturar ao
 * conteúdo. No celular a navegação vira um `<details>`, que abre sem JavaScript.
 */
export function Frame() {
  const pathname = usePathname();
  // O perfil técnico tem o próprio cabeçalho de terminal.
  if (pathname.startsWith("/perfil-tecnico")) return null;

  const isHome = pathname === "/";

  const linkClass = (active: boolean) =>
    cn(
      "pointer-events-auto py-1 font-sans text-[15.6px] font-normal uppercase tracking-[0.08em] text-white underline-offset-[5px] transition-opacity hover:opacity-60",
      active && "underline decoration-1",
    );

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 px-[18px] py-3",
          isHome
            ? "pointer-events-none max-sm:bg-gradient-to-b max-sm:from-black max-sm:to-transparent sm:mix-blend-difference"
            : "border-b border-violet/20 bg-black/85 backdrop-blur",
        )}
      >
        <a
          href={resolveHref(site.linkedin)}
          target="_blank"
          rel="noreferrer"
          className="pointer-events-auto py-2 font-display text-[17px] uppercase leading-none text-white sm:text-[20.4px]"
        >
          LinkedIn
        </a>

        <nav aria-label="Navegação principal" className="hidden gap-x-[9px] sm:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={linkClass(pathname === item.href)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* `key` fecha o menu ao trocar de página */}
        <details
          key={pathname}
          className="pointer-events-auto relative sm:hidden"
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.currentTarget.open = false;
            e.currentTarget.querySelector("summary")?.focus();
          }}
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-sans text-sm uppercase tracking-[0.08em] text-white [&::-webkit-details-marker]:hidden">
            Menu <Menu aria-hidden className="size-5" strokeWidth={1.5} />
          </summary>
          <nav
            aria-label="Navegação principal"
            className="absolute right-0 top-full mt-1 flex w-56 flex-col rounded-2xl border border-violet/40 bg-paper p-2 shadow-[0_20px_60px_-10px_rgba(140,0,242,0.6)]"
          >
            {[...NAV, { href: "/perfil-tecnico", label: "Perfil Técnico" }].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-xl px-4 font-sans text-[15px] text-white",
                  pathname === item.href && "bg-violet/30",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </details>
      </header>

      {isHome && (
        <div className="pointer-events-none fixed bottom-4 left-[14px] z-50 mix-blend-difference">
          <Link
            href="/perfil-tecnico"
            className="pointer-events-auto inline-block py-2 font-sans text-[15px] font-medium uppercase tracking-[0.01em] text-white transition-opacity hover:opacity-60 sm:text-[17px]"
          >
            {site.hintPerfilTecnico}
          </Link>
        </div>
      )}
    </>
  );
}
