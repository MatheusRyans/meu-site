/**
 * Cursos de IA concluídos. Nomes, datas e links vêm da nota "Currículo Lattes"
 * do segundo cérebro; módulos de boas-vindas e cursos em andamento ficam fora.
 * Anthropic e OpenAI estão em profile.certifications (content/site.ts).
 */
export type Course = { title: string; date: string; hours?: string; href?: string };
export type CourseGroup = { org: string; courses: Course[] };

export const aiCourses: CourseGroup[] = [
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
