import type { Episode, Character } from "./data";

export const episodeTitle = (e: Episode) =>
  e.title ?? (e.series === "sideshow" ? `SIDESHOW · Episodio ${e.number}` : `Episodio ${e.number}`);

export const episodeLabel = (e: Episode) =>
  e.series === "main" ? `T${e.season} · E${e.number}`
  : e.series === "special" ? `Especial ${e.number}`
  : `SIDESHOW · E${e.number}`;

export const seriesLabel: Record<Episode["series"], string> = {
  main: "Serie principal",
  special: "Especiales",
  sideshow: "SIDESHOW",
};

export const roleLabel: Record<Character["role"], string> = {
  main: "Protagonista",
  supporting: "Secundario",
  antagonist: "Antagonista",
  npc: "NPC",
  minor: "Menor",
};

export const statusLabel: Record<string, string> = {
  active: "Activo", abstracted: "Abstraído", deceased: "Fallecido",
  unknown: "Desconocido", released: "Estrenado", upcoming: "Próximamente",
  ongoing: "En emisión", ended: "Finalizada",
};
export const statusText = (s: string) => statusLabel[s] ?? s.charAt(0).toUpperCase() + s.slice(1);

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

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "Fecha por anunciar";
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, d)));
};

export const crewRole = (r: string) =>
  ({ "voice actor": "Voz", creator: "Creador", director: "Director", writer: "Guionista", composer: "Compositor",
     producer: "Productor", "executive producer": "Productor ejecutivo", "storyboard artist": "Storyboard",
     "creative supervisor": "Supervisor creativo" } as Record<string, string>)[r] ?? r;
