import { characters, cast, episodes, series, getCharacter, getEpisode, getPerson, resolve, img, imageInfo } from "./data";
import type { Character, Episode, Person, Series } from "./data";
import { translations } from "../i18n/content";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" },
  });

export const list = <T>(results: T[]) => ({ count: results.length, results });

const ref = (kind: string, e: { id: number; slug: string }, name: string) =>
  ({ id: e.id, slug: e.slug, name, url: `/api/${kind}/${e.slug}.json` });

export const serializeSeries = (s: Series) => ({
  ...s,
  poster_url: img(s.poster_path),
  url: `/api/series/${s.slug}.json`,
  translations: { es: translations.es.series[s.slug] ?? null },
});

export const serializeEpisode = (e: Episode) => ({
  ...e,
  translations: { es: translations.es.episodes[e.slug] ?? null },
  cover_url: img(e.cover_path),
  thumbnail_url: img(e.thumbnail_path),
  url: `/api/episodes/${e.slug}.json`,
  page: `/episodios/${e.slug}/`,
  characters: resolve(e.character_ids, getCharacter).map((c) => ref("characters", c, c.name)),
  cast: resolve(e.cast_ids, getPerson).map((p) => ref("cast", p, p.name)),
});

export const serializeCharacter = (c: Character) => ({
  ...c,
  portrait_url: img(c.portrait_path),
  image: imageInfo(c.portrait_path),
  translations: { es: translations.es.characters[c.slug] ?? null },
  url: `/api/characters/${c.slug}.json`,
  page: `/personajes/${c.slug}/`,
  first_appearance: (() => { const e = c.first_appearance_episode_id ? getEpisode(c.first_appearance_episode_id) : undefined; return e ? ref("episodes", e, e.title ?? e.slug) : null; })(),
  episodes: resolve(c.episode_ids, getEpisode).map((e) => ref("episodes", e, e.title ?? e.slug)),
  voice_actors: resolve(c.voice_actor_ids, getPerson).map((p) => ref("cast", p, p.name)),
});

export const serializePerson = (p: Person) => ({
  ...p,
  photo_url: img(p.photo_path),
  image: imageInfo(p.photo_path),
  url: `/api/cast/${p.slug}.json`,
  page: `/reparto/${p.slug}/`,
  characters: resolve(p.character_ids, getCharacter).map((c) => ref("characters", c, c.name)),
  episodes: resolve(p.episode_ids, getEpisode).map((e) => ref("episodes", e, e.title ?? e.slug)),
});

export const endpoints = [
  { method: "GET", path: "/api/index.json", desc: { es: "Índice con todos los recursos y sus conteos.", en: "Index of every resource with its counts." }, example: "/api/index.json" },
  { method: "GET", path: "/api/series.json", desc: { es: "Las 2 series: TADC y SIDESHOW.", en: "The 2 series: TADC and SIDESHOW." }, example: "/api/series.json" },
  { method: "GET", path: "/api/series/{slug}.json", desc: { es: "Una serie por slug (tadc, sideshow).", en: "One series by slug (tadc, sideshow)." }, example: "/api/series/tadc.json" },
  { method: "GET", path: "/api/episodes.json", desc: { es: "Todos los episodios y especiales.", en: "Every episode and special." }, example: "/api/episodes.json" },
  { method: "GET", path: "/api/episodes/{slug}.json", desc: { es: "Episodio con personajes y reparto expandidos.", en: "Episode with expanded characters and cast." }, example: "/api/episodes/pilot.json" },
  { method: "GET", path: "/api/characters.json", desc: { es: "Todos los personajes, con su imagen (url, formato, tamaño, fuente y crédito).", en: "Every character, with its image (url, format, size, source and credit)." }, example: "/api/characters.json" },
  { method: "GET", path: "/api/characters/{slug}.json", desc: { es: "Personaje con imagen, episodios y actores de voz.", en: "Character with image, episodes and voice actors." }, example: "/api/characters/pomni.json" },
  { method: "GET", path: "/api/cast.json", desc: { es: "Actores de voz y equipo creativo.", en: "Voice actors and creative team." }, example: "/api/cast.json" },
  { method: "GET", path: "/api/cast/{slug}.json", desc: { es: "Persona con foto, personajes y episodios.", en: "Person with photo, characters and episodes." }, example: "/api/cast/lizzie-freeman.json" },
  { method: "GET", path: "/api/sideshow.json", desc: { es: "Estado de SIDESHOW, fecha de estreno y sus 7 episodios.", en: "SIDESHOW status, premiere date and its 7 episodes." }, example: "/api/sideshow.json" },
];

export const counts = { series: series.length, episodes: episodes.length, characters: characters.length, cast: cast.length };
