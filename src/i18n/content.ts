import esJson from "../../data/i18n/es.json";
import type { Character, Episode, Series } from "../lib/data";
import type { Locale } from "./index";

/**
 * Textos de la serie traducidos (data/i18n/es.json). Los datos base están en inglés;
 * en inglés se devuelven tal cual y en español se reemplazan los campos traducidos.
 */
interface CharacterText { species_or_type: string; description: string; phrases: string[]; aliases?: string[] }
interface Translations {
  series: Record<string, { description: string }>;
  episodes: Record<string, { synopsis: string }>;
  characters: Record<string, CharacterText>;
}

export const translations: Record<"es", Translations> = { es: esJson as Translations };

export const localizeSeries = (s: Series, lang: Locale): Series =>
  lang === "es" && translations.es.series[s.slug] ? { ...s, ...translations.es.series[s.slug] } : s;

export const localizeEpisode = (e: Episode, lang: Locale): Episode =>
  lang === "es" && translations.es.episodes[e.slug] ? { ...e, ...translations.es.episodes[e.slug] } : e;

export const localizeCharacter = (c: Character, lang: Locale): Character =>
  lang === "es" && translations.es.characters[c.slug]
    ? { ...c, ...translations.es.characters[c.slug], aliases: translations.es.characters[c.slug].aliases ?? c.aliases }
    : c;
