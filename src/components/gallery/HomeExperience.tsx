"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { site } from "@/content/site";
import { GalleryCanvas } from "./GalleryCanvas";

// O holograma e o fundo são só enfeite: ficam fora do JS inicial e entram depois
// que nome, menu e galeria já estão na tela.
const AIHologram = dynamic(
  () => import("@/components/hologram/AIHologram").then((m) => m.AIHologram),
  { ssr: false },
);
const HoloBackground = dynamic(
  () => import("@/components/hologram/HoloBackground").then((m) => m.HoloBackground),
  { ssr: false },
);

/** `true` depois do load, quando o navegador fica ocioso (ou em 1s, no máximo). */
function useIdleAfterLoad() {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let idleId = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      // Safari não tem requestIdleCallback
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(() => setIdle(true), { timeout: 1000 });
      } else {
        timer = setTimeout(() => setIdle(true), 200);
      }
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idleId) window.cancelIdleCallback(idleId);
      clearTimeout(timer);
    };
  }, []);
  return idle;
}

/** Indicador "‹ ──●── ›" com o ponto oscilando; some após o 1º arraste. */
function DragCue({ hidden }: { hidden: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      animate={{ opacity: hidden ? 0 : 1 }}
      transition={{ duration: 0.6 }}
      className="mt-4 flex justify-center text-ink"
    >
      <div className="relative h-6 w-[120px]">
        <ArrowLeft className="absolute left-[2px] top-1/2 size-3 -translate-y-1/2 opacity-35" strokeWidth={1} />
        <span className="absolute left-5 right-5 top-1/2 h-px bg-current opacity-30" />
        <ArrowRight className="absolute right-[2px] top-1/2 size-3 -translate-y-1/2 opacity-30" strokeWidth={1} />
        <motion.span
          className="absolute left-1/2 top-1/2 -ml-[3px] -mt-[3px] size-[7px] rounded-full border border-current"
          animate={reduce ? undefined : { x: [0, 22, -22, 0] }}
          transition={{ duration: 3.2, ease: "easeInOut", repeat: Infinity }}
        />
      </div>
    </motion.div>
  );
}

export function HomeExperience() {
  const [interacted, setInteracted] = useState(false);
  const idle = useIdleAfterLoad();

  const onFirst = useCallback(() => setInteracted(true), []);

  return (
    <main
      className="fixed inset-0 overflow-hidden bg-black text-ink"
      style={{ "--S": "min(50vh, 43vw)" } as React.CSSProperties}
    >
      {/* névoa violeta ambiente */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_44%,rgba(140,0,242,0.28),transparent_70%)]"
      />
      {idle && <HoloBackground />}

      {/* galeria arrastável (cards atravessam o holograma, como vidro) */}
      <div className="absolute inset-0 z-10">
        <GalleryCanvas onFirstInteraction={onFirst} />
      </div>

      {/* vinheta central: mantém o holograma legível sobre os cards */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[15] bg-[radial-gradient(ellipse_32%_46%_at_50%_44%,rgba(0,0,0,0.78),rgba(0,0,0,0.35)_60%,transparent_100%)]"
      />

      {/* base escura: impede que os cards disputem com o nome */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-[42vh] bg-[radial-gradient(ellipse_44%_100%_at_50%_100%,rgba(0,0,0,0.96)_35%,rgba(0,0,0,0.7)_65%,transparent_100%)] max-sm:bg-[linear-gradient(to_top,rgba(0,0,0,0.95)_45%,transparent)]"
      />

      {/* cápsula de vidro atrás da IA (centralizada por `left`: a animação usa o transform) */}
      <div
        aria-hidden
        className="holo-glass capsule-in pointer-events-none absolute z-[16] rounded-[999px] [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)]"
        style={{
          width: "calc(var(--S) * 1.2)",
          height: "calc(var(--S) * 1.75)",
          left: "calc(50% - var(--S) * 0.6)",
          top: "calc(47vh - var(--S) * 0.85)",
        }}
      />

      {idle && (
        <div className="fade-in pointer-events-none absolute inset-0 z-20">
          <AIHologram />
        </div>
      )}

      {/* título */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center px-6 pb-[6.5vh] text-center max-sm:pb-[76px]">
        <h1 className="text-glow font-display text-[clamp(1.75rem,5vw,2.75rem)] font-medium uppercase leading-none tracking-[0.12em]">
          {site.nome}
        </h1>
        <p className="mt-3 font-sans text-sm text-ink/85 sm:text-base">
          {/* no celular, cada parte do headline ocupa uma linha */}
          {site.headline.split(" | ").map((part, i) => (
            <span key={part} className="max-sm:block">
              {i > 0 && <span className="max-sm:hidden"> | </span>}
              {part}
            </span>
          ))}
        </p>
        <p className="mt-3 font-mono text-xs uppercase tracking-[0.28em] text-gold">
          {site.dragHint}
        </p>
        <DragCue hidden={interacted} />
      </div>
    </main>
  );
}
