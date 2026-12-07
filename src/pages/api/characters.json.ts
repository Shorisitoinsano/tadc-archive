import type { APIRoute } from "astro";
import { json, list, serializeCharacter } from "../../lib/api";
import { characters } from "../../lib/data";

export const GET: APIRoute = () => json(list(characters.map(serializeCharacter)));
