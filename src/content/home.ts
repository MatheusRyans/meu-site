/**
 * Textos da nova home. Edite aqui para mudar o que aparece no site.
 */
export const home = {
  hero: {
    eyebrow: "Matheus Ryan · Salvador, BA",
    // O título é dividido para destacar "IA" com o gradiente da marca.
    titleStart: "Engenharia de software com",
    titleAccent: "IA",
    titleEnd: "no centro.",
    subtitle:
      "Crio sistemas que orquestram modelos e agentes com a solidez de um backend Java. Solução premiada no SENAI CIMATEC.",
    ctaPrimary: "Ver projetos",
    ctaSecondary: "Fale comigo",
    photoAlt: "Matheus Ryan sorrindo, de camiseta preta, com luz violeta ao fundo",
  },
  metrics: {
    eyebrow: "// em números",
    items: [
      { value: 3, label: "Projetos entregues", detail: "Synapse · Getrin · AIneedHealth", log: "contando projetos… 03 ok" },
      { value: 2, label: "Hackathons", detail: "1 prêmio · 1 liderança de equipe", log: "contando hackathons… 02 ok" },
      { value: 4, label: "Certificações", detail: "AWS · Cisco", log: "validando certificações… 04 ok" },
    ],
  },
  featured: {
    eyebrow: "// projetos em destaque",
    /** Projetos da pilha, na ordem. Nome, links e print vêm de content/site.ts. */
    items: [
      {
        slug: "synapse",
        award: "Melhor solução industrial · Power Tech 2026",
        summary:
          "Plano de saúde mental para empresas: cada funcionário tem uma sessão por semana com um psicólogo fixo, em total sigilo.",
        tags: ["React 19", "Express", "Postgres", "35 testes", "LGPD"],
      },
      {
        slug: "aineedhealth",
        award: "Líder da equipe · NASA Space Apps 2026",
        summary:
          "Autoavaliação de saúde para astronautas: compara cada valor com a linha de base da pessoa, explica o resultado e diz o que fazer.",
        tags: ["Motor de classificação", "13 testes", "EN / PT", "Dados simulados"],
      },
    ],
    ctaLive: "Ver projeto",
    ctaCase: "Ler o case",
  },
  about: {
    eyebrow: "// sobre",
    /** Manifesto: cada palavra acende ao rolar. Trechos com accent ficam em lavanda. */
    manifesto: [
      { text: "Não escrevo código para impressionar máquinas. Escrevo para que pessoas gastem menos tempo no repetitivo e mais no" },
      { text: "que importa.", accent: true },
      { text: "A IA é a ferramenta; o" },
      { text: "sistema bem construído", accent: true },
      { text: "é o que faz ela funcionar." },
    ],
    photo: {
      src: "/about/nexupp-hub.webp",
      w: 900,
      h: 1200,
      alt: "Matheus Ryan sorrindo no porto ao pôr do sol, de camiseta roxa e crachá, com um navio ao fundo",
      caption: "Lançamento do app da Nexupp",
      place: "Hub de inovação de Salvador",
    },
    logTitle: "git log --graph trajetoria",
    /** Trajetória como commits, do início (em cima) até hoje (embaixo). date vazio = sem data. */
    commits: [
      { type: "init", message: "Ciência da Computação na UNIFACS", date: "2023" },
      { type: "cert", message: "AWS Data Engineering · AWS Cloud Foundations", date: "" },
      { type: "cert", message: "Cisco Cybersecurity Essentials · Cyber Threat Management", date: "" },
      { type: "refactor", message: "troca Ciência da Computação pelo Técnico em Desenvolvimento de Sistemas", date: "2024", detail: "SENAI CIMATEC" },
      { type: "build", message: "Getrin: TCC de gestão de treinamentos industriais", date: "", detail: "SENAI CIMATEC · backend e testes" },
      { type: "start", message: "Engenharia de Software", date: "2026" },
      { type: "join", message: "Diretoria de Projetos da LAMIT", date: "ago 2026", detail: "Liga Acadêmica de Maratona, Inovação e Tecnologia" },
      { type: "feat", message: "Synapse: melhor solução industrial do Power Tech Hackathon 2026", date: "2026", detail: "SENAI CIMATEC" },
      { type: "lead", message: "líder da equipe do AIneedHealth no NASA Space Apps 2026", date: "nov 2026" },
    ],
  },
  stack: {
    eyebrow: "// stack",
    title: "Como eu monto um sistema com IA",
    /** Camadas de cima (IA) para baixo (nuvem). Edite os módulos à vontade. */
    layers: [
      { name: "Agentes & orquestração", role: "decidem, chamam ferramentas e encadeiam passos", modules: ["Claude Code", "MCP", "Alethe", "Muse", "OpenBot", "Orca", "LangChain", "LangGraph", "RAG", "n8n", "Make", "Zapier"] },
      { name: "Modelos", role: "LLMs via API, escolhidos por tarefa e custo", modules: ["Anthropic", "OpenAI", "Gemini", "NVIDIA", "Groq"] },
      { name: "Backend & web", role: "regras de negócio, APIs e interface", modules: ["Java", "Spring Boot", "TypeScript", "Node.js", "Angular", "HTML & CSS"] },
      { name: "Dados", role: "estado, memória, segundo cérebro e busca semântica", modules: ["MySQL", "Supabase", "SQL", "pgvector", "Obsidian"] },
      { name: "Nuvem & entrega", role: "deploy, versionamento e infraestrutura", modules: ["AWS", "Vercel", "Git & GitHub"] },
    ],
  },
  credentials: {
    eyebrow: "// credenciais",
    verifying: "VERIFICANDO…",
    verified: "VERIFICADO",
    linkLabel: "Ver no Credly",
  },
  contact: {
    eyebrow: "// contato",
    titleStart: "Tem um processo que ainda é feito na mão? Vamos colocar",
    titleAccent: "IA",
    titleEnd: "para trabalhar nele.",
    subtitle: "Me conte o problema. Eu desenho o sistema.",
    copyLabel: "Copiar e-mail",
    copied: "Copiado",
    terminal: [
      { prompt: true, text: "agent status" },
      { prompt: false, text: "● online · Matheus Ryan · Salvador, BA (BRT)" },
      { prompt: true, text: "agent chat" },
      { prompt: false, text: "em breve: converse com o meu agente aqui mesmo" },
    ],
    footerBuilt: "Montado ao vivo por @architect · @designer · @data · @copy",
  },
} as const;
