import type { APIRoute } from "astro";
import { json, counts, endpoints } from "../../lib/api";

export const GET: APIRoute = () =>
  json({
    name: "TADC Archive API",
    version: "2.0.0",
    docs: "/es/api/",
    docs_en: "/en/api/",
    counts,
    resources: {
      series: "/api/series.json",
      episodes: "/api/episodes.json",
      characters: "/api/characters.json",
      cast: "/api/cast.json",
      sideshow: "/api/sideshow.json",
    },
    endpoints: endpoints.map(({ method, path, desc }) => ({ method, path, description: desc.es, description_en: desc.en })),
  });
