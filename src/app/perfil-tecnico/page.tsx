import type { Metadata } from "next";
import { TerminalProfile } from "@/components/profile/TerminalProfile";
import { profile } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  path: "/perfil-tecnico",
  title: "Perfil Técnico",
  description: profile.summary,
  image: "/og/perfil-tecnico.jpg",
});

export default function TechnicalProfilePage() {
  return <TerminalProfile />;
}
