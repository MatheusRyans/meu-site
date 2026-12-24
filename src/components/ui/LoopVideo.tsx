"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

export type LoopVideoSource = { mp4: string; webm?: string; poster: string };

/**
 * Vídeo decorativo em loop (sem som). Só toca quando está na tela;
 * com movimento reduzido, fica parado no poster.
 */
export function LoopVideo({ src, className }: { src: LoopVideoSource; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.15 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      poster={src.poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden
      disablePictureInPicture
    >
      {src.webm && <source src={src.webm} type="video/webm" />}
      <source src={src.mp4} type="video/mp4" />
    </video>
  );
}
