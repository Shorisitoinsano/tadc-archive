import type { APIRoute } from "astro";
import { json, serializeCharacter } from "../../../lib/api";
import { characters } from "../../../lib/data";

export function getStaticPaths() {
  return characters.map((c) => ({ params: { slug: c.slug }, props: { c } }));
}
export const GET: APIRoute = ({ props }) => json(serializeCharacter(props.c));
