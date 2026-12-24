import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, projects, site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { resolveHref } from "@/lib/utils";
import { ProjectHero } from "@/components/project/ProjectHero";
import { FeatureCards } from "@/components/project/FeatureCards";
import { AboutCard } from "@/components/project/AboutCard";
import { ClosingCta } from "@/components/project/ClosingCta";
import { LoopVideo } from "@/components/ui/LoopVideo";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projetos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  return project
    ? pageMetadata({
        path: `/projetos/${slug}`,
        title: project.navLabel,
        description: project.description,
        image: `/og/${slug}.jpg`,
      })
    : {};
}

export default async function ProjectPage({ params }: PageProps<"/projetos/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <main
      className={`relative isolate min-h-screen overflow-x-hidden text-ink ${
        project.bgVideo
          ? "bg-black"
          : "bg-black bg-[radial-gradient(ellipse_at_50%_0%,rgba(140,0,242,0.35)_0%,rgba(40,0,80,0.25)_35%,#000_75%)]"
      }`}
    >
      {project.bgVideo && (
        // Fundo da página: vídeo fixo atrás de tudo, escurecido para a leitura.
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
          <LoopVideo src={project.bgVideo} className="size-full object-cover" />
          <div className="absolute inset-0 bg-black/55" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_0%,rgba(0,0,0,0.55)_75%)]" />
        </div>
      )}
      <ProjectHero project={project} />
      <FeatureCards project={project} />
      <AboutCard project={project} />
      <ClosingCta project={project} />

      <footer className="mx-auto mt-24 flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-[30px] pb-10 font-sans text-xs uppercase tracking-[0.18em] text-ink/60">
        <span>© {site.nome}</span>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {!site.email.startsWith("{{") && (
            <a href={`mailto:${site.email}`} className="py-1.5 hover:text-ink">
              {site.email}
            </a>
          )}
          <a href={resolveHref(site.github)} className="py-1.5 hover:text-ink">
            GitHub
          </a>
          <Link href="/" className="py-1.5 hover:text-ink">
            Home
          </Link>
        </div>
      </footer>
    </main>
  );
}
