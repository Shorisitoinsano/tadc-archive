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
  main: "bg-jester text-ink-950",
  supporting: "bg-cyan text-ink-950",
  antagonist: "bg-pomni text-white",
  npc: "bg-violet text-white",
  minor: "bg-ink-600 text-cream",
};

/** Fondo temático detrás de los retratos recortados, según el rol del personaje. */
export const roleBackdrop: Record<Character["role"], string> = {
  main: "from-jester/35 via-ink-800 to-ink-900",
  supporting: "from-cyan/30 via-ink-800 to-ink-900",
  antagonist: "from-pomni/35 via-ink-800 to-ink-900",
  npc: "from-violet/35 via-ink-800 to-ink-900",
  minor: "from-ink-600 via-ink-800 to-ink-900",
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
