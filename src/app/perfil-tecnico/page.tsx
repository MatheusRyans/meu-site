import type { Metadata } from "next";
import { TerminalProfile } from "@/components/profile/TerminalProfile";
import { profile, site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  path: "/perfil-tecnico",
  title: "Perfil Técnico",
  description: `Stack, experiência e certificações de ${site.nome}: ${profile.stack.join(", ").replaceAll(" | ", ", ")}.`,
  image: "/og/perfil-tecnico.jpg",
});

export default function TechnicalProfilePage() {
  return <TerminalProfile />;
}
