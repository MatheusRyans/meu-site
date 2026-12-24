"use client";

import { useRef, useSyncExternalStore } from "react";
import { AGENTS, getAgentLog, getAgentLogServer, subscribeAgentLog } from "@/lib/agents";
import { GLYPHS, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

/**
 * Barra de status fixa na base da tela: a última ação da equipe de agentes,
 * entre as coordenadas e o relógio do <HudFrame />. Tem fundo próprio, então
 * nunca fica por cima do texto da página.
 * Decorativa (aria-hidden); aparece só em telas grandes.
 */
export function AgentLog({ show }: { show: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const entries = useSyncExternalStore(subscribeAgentLog, getAgentLog, getAgentLogServer);
  const last = entries.at(-1);
  const lastId = last?.id ?? 0;

  useGSAP(
    () => {
      const el = root.current?.querySelector<HTMLElement>("[data-log-new]");
      if (!el || prefersReducedMotion()) return;
      gsap.fromTo(el.closest("[data-log-row]"), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: "power2.out" });
      gsap.from(el, { duration: 0.8, scrambleText: { text: el.textContent ?? "", chars: GLYPHS, speed: 0.6 }, ease: "none" });
    },
    { scope: root, dependencies: [lastId] },
  );

  return (
    <div
      ref={root}
      aria-hidden
      className={`agent-log pointer-events-none fixed inset-x-0 bottom-0 z-[39] hidden h-12 items-center justify-center border-t border-white/[0.06] bg-tinta/95 font-code text-xs uppercase tracking-[0.12em] transition-opacity duration-700 lg:flex ${show ? "opacity-100" : "opacity-0"}`}
    >
      {last && (
        <p key={last.id} data-log-row className="flex max-w-[42vw] gap-2 whitespace-nowrap">
          <span style={{ color: AGENTS[last.agent].color }}>{AGENTS[last.agent].name}</span>
          <span className="text-white/60">→</span>
          <span data-log-new className="truncate text-white/70">
            {last.text}
          </span>
        </p>
      )}
    </div>
  );
}
