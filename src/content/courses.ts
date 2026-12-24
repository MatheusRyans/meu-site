/**
 * Cursos de IA concluídos. Nomes, datas e links vêm da nota "Currículo Lattes"
 * do segundo cérebro; módulos de boas-vindas e cursos em andamento ficam fora.
 * O badge da OpenAI vale até 19/06/2027.
 */
export type Course = { title: string; date: string; hours?: string; href?: string };
export type CourseGroup = { org: string; courses: Course[] };

export const aiCourses: CourseGroup[] = [
  {
    org: "Claude Academy (Anthropic)",
    courses: [
      { title: "AI Fluency: Framework and foundations", date: "dez 2026", href: "https://academy.claude.com/badges/e98a960d-8c9f-44d3-bb28-345afd17c377" },
      { title: "Claude Code 101", date: "dez 2026", href: "https://academy.claude.com/badges/4ba61a74-d51c-4d25-b603-a21a3b278cb8" },
      { title: "Introduction to Claude Cowork", date: "dez 2026", href: "https://academy.claude.com/badges/75c04dad-d644-4c01-91c2-814948eb4f64" },
      { title: "Claude 101", date: "dez 2026", href: "https://academy.claude.com/badges/3459d947-c973-4690-973b-9679b92cef57" },
      { title: "Introduction to subagents", date: "dez 2026" },
    ],
  },
  {
    org: "OpenAI Academy",
    courses: [
      { title: "AI Foundations", date: "dez 2026", href: "https://oaiacademy.credential.net/48fd4c91-c5f9-4ced-84cc-b60c29747155" },
    ],
  },
  {
    org: "DIO",
    courses: [
      { title: "Fundamentos da IA Moderna: Machine Learning, LLMs, IA Generativa e Agentes", date: "set 2026", hours: "2 h", href: "https://www.dio.me/certificate/BRIYMXPT" },
      { title: "Potencializando Seus Estudos e Carreira com IA (Chatbots, Copilotos e Agentes)", date: "set 2026", hours: "2 h", href: "https://www.dio.me/certificate/KE59PQBX" },
      { title: "Introdução à Engenharia de Prompts", date: "set 2026", hours: "1 h", href: "https://www.dio.me/certificate/DDT6LPSD" },
      { title: "Vibe Coding: Criando uma Solução de Negócio com Agentes de IA", date: "set 2026", hours: "1 h", href: "https://www.dio.me/certificate/5LFLUMVY" },
      { title: "One Person Business: Como Gerir e Organizar um Negócio de Uma Pessoa com Agentes de IA", date: "set 2026", hours: "1 h", href: "https://www.dio.me/certificate/35MWTOTV" },
      { title: "Introdução ao Machine Learning", date: "dez 2026", hours: "2 h", href: "https://www.dio.me/certificate/YTCZ4T68" },
      { title: "Treinamento Supervisionado para Machine Learning", date: "dez 2026", hours: "2 h", href: "https://www.dio.me/certificate/VXP22HW6" },
      { title: "Aprendizado por Reforço em Machine Learning", date: "dez 2026", hours: "1 h", href: "https://www.dio.me/certificate/ASLU6SMG" },
      { title: "Tipos de Redes de Deep Learning", date: "dez 2026", hours: "2 h", href: "https://www.dio.me/certificate/8L1DKG8N" },
      { title: "Redes de Deep Learning", date: "dez 2026", hours: "1 h", href: "https://www.dio.me/certificate/QLBE5S8P" },
    ],
  },
];
