import type { APIRoute } from "astro";
import { json, list, serializeEpisode } from "../../lib/api";
import { episodes } from "../../lib/data";

export const GET: APIRoute = () => json(list(episodes.map(serializeEpisode)));
