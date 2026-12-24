import type { MetadataRoute } from "next";
import { projects, site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...projects.map((p) => `/projetos/${p.slug}`), "/perfil-tecnico"].map((path) => ({
    url: `${site.url}${path}`,
  }));
}
