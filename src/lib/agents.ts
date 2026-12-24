/**
 * A "equipe" de agentes que monta o site enquanto a pessoa rola.
 * Cada seção registra o que cada agente fez com agentLog(); o <AgentLog />
 * mostra as últimas linhas no canto da tela.
 */
export type AgentId = "architect" | "designer" | "data" | "copy";

export const AGENTS: Record<AgentId, { name: string; color: string }> = {
  architect: { name: "@architect", color: "var(--color-lavanda)" },
  designer: { name: "@designer", color: "#e879f9" },
  data: { name: "@data", color: "var(--color-lima)" },
  copy: { name: "@copy", color: "#7dd3fc" },
};

export type AgentEntry = { id: number; agent: AgentId; text: string };

const MAX = 6;
const EMPTY: AgentEntry[] = [];
let entries: AgentEntry[] = EMPTY;
let seq = 0;
const fired = new Set<string>();
const listeners = new Set<() => void>();

/**
 * Registra uma ação de agente. Com `key`, a ação só entra uma vez por visita
 * (rolar para cima e para baixo não repete o log).
 */
export function agentLog(agent: AgentId, text: string, key?: string) {
  if (key) {
    if (fired.has(key)) return;
    fired.add(key);
  }
  entries = [...entries.slice(-(MAX - 1)), { id: ++seq, agent, text }];
  listeners.forEach((l) => l());
}

export function subscribeAgentLog(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getAgentLog = () => entries;
export const getAgentLogServer = () => EMPTY;

/* Fim da montagem: o rodapé foi alcançado. Acontece uma vez por visita;
   o HUD usa para fechar a história ("Deploy ok · 100%"). */
let assembled = false;
const assembledListeners = new Set<() => void>();

export function markSiteAssembled() {
  if (assembled) return;
  assembled = true;
  assembledListeners.forEach((l) => l());
}

export const isSiteAssembled = () => assembled;

export function onSiteAssembled(listener: () => void) {
  assembledListeners.add(listener);
  return () => {
    assembledListeners.delete(listener);
  };
}
