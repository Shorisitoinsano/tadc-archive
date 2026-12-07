import type { APIRoute } from "astro";
import { json, list, serializeSeries } from "../../lib/api";
import { series } from "../../lib/data";

export const GET: APIRoute = () => json(list(series.map(serializeSeries)));
