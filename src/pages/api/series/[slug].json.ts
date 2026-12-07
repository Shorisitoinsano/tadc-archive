import type { APIRoute } from "astro";
import { json, serializeSeries } from "../../../lib/api";
import { series } from "../../../lib/data";

export function getStaticPaths() {
  return series.map((s) => ({ params: { slug: s.slug }, props: { s } }));
}
export const GET: APIRoute = ({ props }) => json(serializeSeries(props.s));
