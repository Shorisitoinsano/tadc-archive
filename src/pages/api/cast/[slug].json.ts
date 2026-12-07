import type { APIRoute } from "astro";
import { json, serializePerson } from "../../../lib/api";
import { cast } from "../../../lib/data";

export function getStaticPaths() {
  return cast.map((p) => ({ params: { slug: p.slug }, props: { p } }));
}
export const GET: APIRoute = ({ props }) => json(serializePerson(props.p));
