import type { Character } from "./data";

/** Estilos por rol (no dependen del idioma; las etiquetas viven en src/i18n). */
export const roleTone: Record<Character["role"], string> = {
  main: "bg-yellow text-ink-950",
  supporting: "bg-blue text-white",
  antagonist: "bg-red text-white",
  npc: "bg-sky text-ink-950",
  minor: "bg-ink-700 text-paper",
};

/** Fondo temático detrás de los retratos recortados, según el rol del personaje. */
export const roleBackdrop: Record<Character["role"], string> = {
  main: "from-yellow/35 via-ink-800 to-ink-900",
  supporting: "from-blue/50 via-ink-800 to-ink-900",
  antagonist: "from-red/40 via-ink-800 to-ink-900",
  npc: "from-sky/30 via-ink-800 to-ink-900",
  minor: "from-ink-700 via-ink-800 to-ink-900",
};

export const initials = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");
