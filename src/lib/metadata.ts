import type { Metadata } from "next";
import { site } from "@/content/site";

/** Metadados de uma página, com a própria capa de compartilhamento. */
export function pageMetadata({
  path,
  title,
  description,
  image,
}: {
  path: string;
  /** Sem título = home (usa o título padrão do layout). */
  title?: string;
  description: string;
  image: string;
}): Metadata {
  const shareTitle = title ? `${title} — ${site.nome}` : site.titulo;
  const images = [{ url: image, width: 1200, height: 630, alt: shareTitle }];
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: site.nome,
      url: path,
      title: shareTitle,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}
