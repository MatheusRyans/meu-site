import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black bg-[radial-gradient(ellipse_at_50%_0%,rgba(140,0,242,0.35)_0%,rgba(40,0,80,0.25)_35%,#000_75%)] px-6 text-center text-ink">
      <p className="font-mono text-sm tracking-[0.2em] text-gold">404</p>
      <h1 className="mt-4 font-editorial text-[clamp(2.25rem,5vw,3.75rem)] leading-none tracking-[-0.02em]">
        Página não encontrada
      </h1>
      <p className="mt-5 max-w-[36ch] font-sans text-[15px] leading-relaxed text-ink/70">
        O endereço pode ter mudado ou sido digitado errado.
      </p>
      <Button asChild className="mt-9">
        <Link href="/">Voltar para a home</Link>
      </Button>
    </main>
  );
}
