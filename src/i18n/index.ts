import type { Episode, Character, Series } from "../lib/data";
import { es } from "./es";
import { en } from "./en";
import { localizeCharacter, localizeEpisode, localizeSeries } from "./content";

export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

const dictionaries = { es, en };

export const getLocale = (value?: string): Locale =>
  (locales as readonly string[]).includes(value ?? "") ? (value as Locale) : defaultLocale;

/** Rutas estáticas de una página sin parámetros propios: una por idioma. */
export const localePaths = () => locales.map((lang) => ({ params: { lang } }));

/** Duplica las rutas dinámicas de una página ([slug]) para cada idioma. */
export const withLocales = <P extends Record<string, string>, R>(entries: { params: P; props: R }[]) =>
  locales.flatMap((lang) => entries.map((e) => ({ params: { ...e.params, lang }, props: e.props })));

/** Misma página en otro idioma: cambia solo el prefijo; fuera de /es/ y /en/ (p. ej. el 404) lleva al inicio de ese idioma. */
export const switchLocale = (pathname: string, to: Locale) =>
  /^\/(es|en)(\/|$)/.test(pathname) ? pathname.replace(/^\/(es|en)(?=\/|$)/, `/${to}`) : `/${to}/`;

/**
 * Todo lo que una vista necesita para hablar un idioma: diccionario, enlaces localizados
 * y los formateadores que dependen del idioma (títulos, etiquetas, fechas, estados, roles).
 */
export function useI18n(value?: string) {
  const lang = getLocale(value);
  const t = dictionaries[lang];

  /** Ruta interna localizada: href("/episodios/") -> "/es/episodios/". */
  const href = (path: string) => `/${lang}${path}`;

  const episodeTitle = (e: Episode) =>
    e.title ?? (e.series === "sideshow" ? t.episode.sideshowTitle(e.number) : t.episode.title(e.number));

  const episodeLabel = (e: Episode) =>
    e.series === "main" ? `T${e.season} · E${e.number}`
    : e.series === "special" ? t.episode.special(e.number)
    : `SIDESHOW · E${e.number}`;

  const roleLabel = (r: Character["role"]) => t.roles[r];
  const statusText = (s: string) => t.status[s] ?? s.charAt(0).toUpperCase() + s.slice(1);
  const crewRole = (r: string) => t.crew[r] ?? r;

  const formatDate = (iso: string | null | undefined) => {
    if (!iso) return t.date.unknown;
    const [y, m, d] = iso.split("-").map(Number);
    return new Intl.DateTimeFormat(t.date.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(new Date(Date.UTC(y, m - 1, d)));
  };

  /** Contenido de la serie en el idioma activo (sinopsis, descripciones, frases, alias). */
  const episode = (e: Episode) => localizeEpisode(e, lang);
  const character = (c: Character) => localizeCharacter(c, lang);
  const series = (s: Series) => localizeSeries(s, lang);

  return { lang, t, href, episode, character, series, episodeTitle, episodeLabel, roleLabel, statusText, crewRole, formatDate };
}
