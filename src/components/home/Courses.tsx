import { ArrowUpRight, ChevronDown } from "lucide-react";
import { aiCourses, type Course } from "@/content/courses";
import { home } from "@/content/home";
import { ScrollTrigger } from "@/lib/motion";

/** Acima disto, a lista da instituição começa recolhida. */
const OPEN_LIMIT = 6;

function CourseList({ org, courses }: { org: string; courses: Course[] }) {
  return (
    <ul aria-label={`Cursos: ${org}`}>
      {courses.map((c) => (
        <li
          key={c.title}
          className="grid gap-x-6 gap-y-1 border-t border-white/10 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
        >
          <p className="font-body text-base leading-snug text-white">{c.title}</p>
          <div className="flex min-h-11 items-center gap-5 font-code text-xs uppercase tracking-[0.12em] text-white/60 sm:justify-end">
            <span>
              {c.date}
              {c.hours && ` · ${c.hours}`}
            </span>
            {c.href && (
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 text-lavanda transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima"
              >
                {home.credentials.courseLink}
                <ArrowUpRight className="size-3.5" aria-hidden />
                <span className="sr-only">: {c.title} (abre em nova aba)</span>
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Cursos de IA por instituição. Lista longa recolhe para não esticar a página;
 * ao abrir, a altura muda e os gatilhos das seções de baixo são recalculados.
 */
export function Courses() {
  return (
    <div className="mt-16 md:mt-24">
      <h3 className="mb-8 font-brand text-[clamp(1.6rem,2.6vw,2.4rem)] font-medium tracking-[-0.03em] text-white">
        {home.credentials.coursesTitle}
      </h3>
      <div className="space-y-10">
        {aiCourses.map(({ org, courses }) => {
          const count = `${courses.length} ${courses.length === 1 ? "curso" : "cursos"}`;
          const header = (
            <>
              <span className="font-body text-lg font-medium text-white">{org}</span>
              <span className="font-code text-xs uppercase tracking-[0.14em] text-white/60">{count}</span>
            </>
          );
          if (courses.length <= OPEN_LIMIT)
            return (
              <div key={org}>
                <h4 className="flex items-baseline justify-between gap-4 pb-4">{header}</h4>
                <CourseList org={org} courses={courses} />
              </div>
            );
          return (
            <details key={org} onToggle={() => ScrollTrigger.refresh()} className="group border-b border-white/10">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 pb-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lima [&::-webkit-details-marker]:hidden">
                <h4 className="flex flex-1 items-baseline justify-between gap-4">{header}</h4>
                <ChevronDown className="size-4 text-lavanda transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </summary>
              <CourseList org={org} courses={courses} />
            </details>
          );
        })}
      </div>
    </div>
  );
}
