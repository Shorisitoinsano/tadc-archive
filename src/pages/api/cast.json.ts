import type { APIRoute } from "astro";
import { json, list, serializePerson } from "../../lib/api";
import { cast } from "../../lib/data";

export const GET: APIRoute = () => json(list(cast.map(serializePerson)));
