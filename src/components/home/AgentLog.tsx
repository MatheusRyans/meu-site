"use client";

import { useRef, useSyncExternalStore } from "react";
import { AGENTS, getAgentLog, getAgentLogServer, subscribeAgentLog } from "@/lib/agents";
import { GLYPHS, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

const VISIBLE = 4;

/**
 * Log fixo no canto inferior direito: as últimas ações da equipe de agentes.
 * A linha mais nova decodifica ao entrar; as antigas vão apagando.
 * Decorativo (aria-hidden); aparece só em telas grandes.
 */
export function AgentLog({ show }: { show: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const entries = useSyncExternalStore(subscribeAgentLog, getAgentLog, getAgentLogServer);
  const visible = entries.slice(-VISIBLE);
  const lastId = visible.at(-1)?.id ?? 0;

  useGSAP(
    () => {
      const el = root.current?.querySelector<HTMLElement>("[data-log-new]");
      if (!el || prefersReducedMotion()) return;
      // Anima o conteúdo, não o <li>: a opacidade do <li> (linhas antigas
      // apagando) fica com o React, sem o GSAP sobrescrever.
      gsap.fromTo(el.closest("[data-log-row]"), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: "power2.out" });
      gsap.from(el, { duration: 0.8, scrambleText: { text: el.textContent ?? "", chars: GLYPHS, speed: 0.6 }, ease: "none" });
    },
    { scope: root, dependencies: [lastId] },
  );

  return (
    <div
      ref={root}
      aria-hidden
      className={`agent-log pointer-events-none fixed bottom-12 right-10 z-40 hidden w-[340px] border border-white/[0.06] bg-tinta/75 px-3 py-2.5 backdrop-blur-md font-code text-[10px] uppercase tracking-[0.12em] transition-opacity duration-700 lg:block ${show && entries.length ? "opacity-100" : "opacity-0"}`}
    >
      <ul className="flex flex-col gap-1">
        {visible.map((e, i) => {
          const isNew = i === visible.length - 1;
          return (
            <li
              key={e.id}
              className="flex gap-2 whitespace-nowrap transition-opacity duration-300"
              style={{ opacity: isNew ? 1 : 0.25 + (0.5 * (i + 1)) / visible.length }}
            >
              <span data-log-row className="flex min-w-0 gap-2">
                <span style={{ color: AGENTS[e.agent].color }}>{AGENTS[e.agent].name}</span>
                <span className="text-white/30">→</span>
                <span data-log-new={isNew ? "" : undefined} className="truncate text-white/70">
                  {e.text}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
