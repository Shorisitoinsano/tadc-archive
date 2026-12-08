import { characters, cast, episodes, series, getCharacter, getEpisode, getPerson, resolve, img, imageInfo } from "./data";
import type { Character, Episode, Person, Series } from "./data";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" },
  });

export const list = <T>(results: T[]) => ({ count: results.length, results });

const ref = (kind: string, e: { id: number; slug: string }, name: string) =>
  ({ id: e.id, slug: e.slug, name, url: `/api/${kind}/${e.slug}.json` });

export const serializeSeries = (s: Series) => ({ ...s, poster_url: img(s.poster_path), url: `/api/series/${s.slug}.json` });

export const serializeEpisode = (e: Episode) => ({
  ...e,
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
  { method: "GET", path: "/api/index.json", desc: "Índice con todos los recursos y sus conteos.", example: "/api/index.json" },
  { method: "GET", path: "/api/series.json", desc: "Las 2 series: TADC y SIDESHOW.", example: "/api/series.json" },
  { method: "GET", path: "/api/series/{slug}.json", desc: "Una serie por slug (tadc, sideshow).", example: "/api/series/tadc.json" },
  { method: "GET", path: "/api/episodes.json", desc: "Todos los episodios y especiales.", example: "/api/episodes.json" },
  { method: "GET", path: "/api/episodes/{slug}.json", desc: "Episodio con personajes y reparto expandidos.", example: "/api/episodes/pilot.json" },
  { method: "GET", path: "/api/characters.json", desc: "Todos los personajes, con su imagen (url, formato, tamaño, fuente y crédito).", example: "/api/characters.json" },
  { method: "GET", path: "/api/characters/{slug}.json", desc: "Personaje con imagen, episodios y actores de voz.", example: "/api/characters/pomni.json" },
  { method: "GET", path: "/api/cast.json", desc: "Actores de voz y equipo creativo.", example: "/api/cast.json" },
  { method: "GET", path: "/api/cast/{slug}.json", desc: "Persona con foto, personajes y episodios.", example: "/api/cast/lizzie-freeman.json" },
  { method: "GET", path: "/api/sideshow.json", desc: "Estado de SIDESHOW, fecha de estreno y sus 7 episodios.", example: "/api/sideshow.json" },
];

export const counts = { series: series.length, episodes: episodes.length, characters: characters.length, cast: cast.length };
