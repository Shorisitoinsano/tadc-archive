import type { APIRoute } from "astro";
import { json, serializeEpisode, serializeSeries } from "../../lib/api";
import { episodes, getSeriesBySlug, firstSideshowDate } from "../../lib/data";

export const GET: APIRoute = () => {
  const eps = episodes.filter((e) => e.series === "sideshow");
  const s = getSeriesBySlug("sideshow");
  return json({
    series: s ? serializeSeries(s) : null,
    premiere_date: firstSideshowDate(),
    episode_count: eps.length,
    released: eps.filter((e) => e.status === "released").length,
    episodes: eps.map(serializeEpisode),
  });
};
