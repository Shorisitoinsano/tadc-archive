import seriesJson from "../../data/series.json";
import episodesJson from "../../data/episodes.json";
import charactersJson from "../../data/characters.json";
import castJson from "../../data/cast.json";
import imagesJson from "../../data/images.json";

export interface Source { url: string; retrieved_at: string; license: string }

export interface Series {
  id: number; slug: string; name: string; status: string;
  first_aired: string | null; last_aired: string | null;
  creator: string; studio: string; platforms: string[];
  episode_count: number; description: string; poster_path: string | null;
  sources: Source[];
}

export interface Episode {
  id: number; series: "main" | "special" | "sideshow";
  season: number | null; number: number; slug: string;
  title: string | null; air_date: string | null; runtime_minutes: number | null;
  synopsis: string | null; director: string | null; writer: string | null;
  youtube_id: string | null; youtube_url: string | null; netflix_url: string | null;
  status: "released" | "upcoming" | string;
  thumbnail_path: string | null; cover_path: string | null;
  character_ids: number[]; cast_ids: number[]; sources: Source[];
}

export interface Character {
  id: number; slug: string; name: string; aliases: string[];
  species_or_type: string; role: "main" | "supporting" | "antagonist" | "npc" | "minor";
  status: string; description: string;
  first_appearance_episode_id: number | null; episode_ids: number[];
  voice_actor_ids: number[]; portrait_path: string | null;
  phrases: string[]; sources: Source[];
}

export interface Person {
  id: number; slug: string; name: string; roles: string[];
  character_ids: number[]; episode_ids: number[];
  photo_path: string | null; sources: Source[];
}

export const series = seriesJson as unknown as Series[];
export const episodes = episodesJson as unknown as Episode[];
export const characters = charactersJson as unknown as Character[];
export const cast = castJson as unknown as Person[];

const byId = <T extends { id: number }>(list: T[]) => new Map(list.map((i) => [i.id, i]));
const episodeMap = byId(episodes);
const characterMap = byId(characters);
const castMap = byId(cast);

export const getEpisode = (id: number) => episodeMap.get(id);
export const getCharacter = (id: number) => characterMap.get(id);
export const getPerson = (id: number) => castMap.get(id);

/** Resuelve ids a entidades descartando referencias huérfanas (edge case de datos). */
export const resolve = <T>(ids: number[] | undefined, getter: (id: number) => T | undefined): T[] =>
  (ids ?? []).map(getter).filter((x): x is T => x !== undefined);

export const getSeriesBySlug = (slug: string) => series.find((s) => s.slug === slug);

/** Ruta pública de una imagen; devuelve null si el dato no la trae. */
export const img = (path: string | null | undefined) => (path ? `/images${path}` : null);

/** Registro de una imagen (data/images.json): dimensiones, fuente y crédito. */
export interface ImageRecord { id: string; local_path: string; original_url: string; source_site: string; credit: string; width: number; height: number; retrieved_at: string }
const imageMap = new Map((imagesJson as ImageRecord[]).map((r) => [r.local_path, r]));

/** Ficha pública de la imagen de un recurso: el archivo se sirve tal cual, sin transformar. */
export const imageInfo = (path: string | null | undefined) => {
  const rec = path ? imageMap.get(`/images${path}`) : undefined;
  if (!path || !rec) return null;
  return {
    url: `/images${path}`,
    format: path.split(".").pop() ?? "",
    width: rec.width,
    height: rec.height,
    source: rec.source_site,
    source_url: rec.original_url,
    credit: rec.credit,
  };
};

export const releasedEpisodes = () => episodes.filter((e) => e.status === "released");

/** Orden de lectura: serie principal, especiales, SIDESHOW. */
const order = { main: 0, special: 1, sideshow: 2 } as const;
export const orderedEpisodes = [...episodes].sort(
  (a, b) => order[a.series] - order[b.series] || a.number - b.number,
);

export const episodeNeighbors = (ep: Episode) => {
  const i = orderedEpisodes.findIndex((e) => e.id === ep.id);
  return { prev: orderedEpisodes[i - 1] as Episode | undefined, next: orderedEpisodes[i + 1] as Episode | undefined };
};

export const sideshowSeries = () => getSeriesBySlug("sideshow");
export const firstSideshowDate = () =>
  episodes.find((e) => e.series === "sideshow" && e.air_date)?.air_date ?? null;
