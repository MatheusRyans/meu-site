"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isSiteAssembled, onSiteAssembled } from "@/lib/agents";
import { GLYPHS, ScrollTrigger, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

const DONE_TEXT = "Deploy ok · 100%";
const LIME = "rgb(200 255 46 / 0.95)";
const LAVANDA_30 = "rgb(182 155 255 / 0.3)";

/**
 * Moldura de interface fixa: cantoneiras, coordenadas de Salvador, relógio
 * ao vivo (horário da Bahia), status "SYSTEM ONLINE" e progresso do scroll.
 * Decorativa: escondida de leitores de tela.
 */
export function HudFrame({ show }: { show: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [time, setTime] = useState("--:--:--");

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Bahia",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useGSAP(
    () => {
      gsap.set("[data-hud-item]", { autoAlpha: 0 });
      if (!show) return;
      gsap.to("[data-hud-item]", { autoAlpha: 1, duration: 0.8, stagger: 0.06, delay: 1.2, ease: "power2.out" });
      gsap.utils.toArray<HTMLElement>("[data-hud-text]").forEach((el, i) => {
        // A home fica montada em segundo plano entre páginas e, ao sair, as
        // animações são desfeitas (o que pode restaurar um texto antigo).
        // O texto certo vem do React em data-text.
        if (el.dataset.text) el.textContent = el.dataset.text;
        gsap.from(el, {
          delay: 1.3 + i * 0.1,
          duration: 1,
          scrambleText: { text: el.textContent ?? "", chars: GLYPHS, speed: 0.5 },
        });
      });

      const st = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          if (progress.current) progress.current.textContent = String(Math.round(self.progress * 100)).padStart(3, "0");
        },
      });
      return () => st.kill();
    },
    { scope: root, dependencies: [show] },
  );

  // Fim da montagem (rodapé alcançado, uma vez por visita): o status vira
  // "Deploy ok · 100%" e as cantoneiras piscam em lima, em sentido horário.
  // O texto vem do estado (React), não de uma troca no DOM: assim nenhuma
  // animação de entrada consegue reverter o status ao voltar para a home.
  const assembled = useSyncExternalStore(onSiteAssembled, isSiteAssembled, () => false);
  // Já montado ao montar o HUD, ou já animado uma vez: não repete.
  const played = useRef(isSiteAssembled());
  useGSAP(
    () => {
      // Só anima quando acontece agora; voltando à home, já entra montado.
      if (!assembled || played.current) return;
      played.current = true;
      const status = root.current?.querySelector<HTMLElement>("[data-hud-status]");
      const [topLeft, topRight, bottomLeft, bottomRight] = gsap.utils.toArray<HTMLElement>("[data-hud-corner]", root.current);
      const clockwise = [topLeft, topRight, bottomRight, bottomLeft];
      const tl = gsap.timeline();
      if (status && !prefersReducedMotion()) {
        // Parte do texto antigo e decodifica da esquerda para a direita até o
        // mesmo texto que o React já renderizou.
        status.textContent = "System online";
        tl.to(status, { duration: 0.8, scrambleText: { text: DONE_TEXT, chars: GLYPHS, speed: 0.6 }, ease: "none" }, 0);
      }
      // Só cor (sem deslocamento), então vale também com movimento reduzido.
      tl.to(clockwise, { borderColor: LIME, duration: 0.12, stagger: 0.06, ease: "power2.out" }, 0).to(
        clockwise,
        { borderColor: LAVANDA_30, duration: 0.6, stagger: 0.06, ease: "expo.out" },
        0.18,
      );
    },
    { scope: root, dependencies: [assembled] },
  );

  const corner = "absolute size-4 border-lavanda/30";

  return (
    <div ref={root} aria-hidden className="pointer-events-none fixed inset-3 z-40 hidden font-code text-[10px] uppercase tracking-[0.16em] text-lavanda/60 sm:block">
      <span data-hud-item data-hud-corner className={`${corner} left-0 top-0 border-l border-t`} />
      <span data-hud-item data-hud-corner className={`${corner} right-0 top-0 border-r border-t`} />
      <span data-hud-item data-hud-corner className={`${corner} bottom-0 left-0 border-b border-l`} />
      <span data-hud-item data-hud-corner className={`${corner} bottom-0 right-0 border-b border-r`} />

      <div data-hud-item className="absolute bottom-3 left-7 flex gap-6 lg:bottom-1">
        <span data-hud-text>12°58′S 38°30′W</span>
        <span data-hud-text className="hidden md:inline">Salvador · BR</span>
      </div>

      <div data-hud-item className="absolute bottom-3 right-7 flex items-center gap-6 lg:bottom-1">
        <span className="tabular-nums">{time} BRT</span>
        <span className="flex items-center gap-2 text-lima">
          <span className="size-1.5 animate-pulse rounded-full bg-lima" />
          <span data-hud-text data-hud-status data-text={assembled ? DONE_TEXT : "System online"}>
            {assembled ? DONE_TEXT : "System online"}
          </span>
        </span>
      </div>

      <div data-hud-item className="absolute right-1 top-1/2 hidden -translate-y-1/2 [writing-mode:vertical-rl] lg:block">
        <span>Scroll </span>
        <span ref={progress} className="tabular-nums text-white/80">000</span>
        <span>%</span>
      </div>
    </div>
  );
}
