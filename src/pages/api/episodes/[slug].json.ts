import type { APIRoute } from "astro";
import { json, serializeEpisode } from "../../../lib/api";
import { episodes } from "../../../lib/data";

export function getStaticPaths() {
  return episodes.map((e) => ({ params: { slug: e.slug }, props: { e } }));
}
export const GET: APIRoute = ({ props }) => json(serializeEpisode(props.e));
