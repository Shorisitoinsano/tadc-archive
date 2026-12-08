// Prueba de humo de la API estática y de las rutas del sitio.
// Uso: npm run build && npm run preview  (en otra terminal) -> npm run test:api
import assert from "node:assert/strict";

const BASE = process.env.API_BASE || "http://localhost:4321";

const get = async (path, status = 200) => {
  const res = await fetch(`${BASE}${path}`);
  assert.equal(res.status, status, `${path} -> ${res.status} (esperado ${status})`);
  return res;
};
const getJson = async (path) => {
  const res = await get(path);
  assert.match(res.headers.get("content-type") ?? "", /json/, `${path} no es JSON`);
  return res.json();
};
const ok = (m) => console.log(`✔ ${m}`);

console.log(`Probando ${BASE}\n`);

const index = await getJson("/api/index.json");
assert.ok(index.resources.episodes && index.counts.characters > 0); ok("/api/index.json");

const series = await getJson("/api/series.json");
assert.equal(series.count, 2);
assert.equal((await getJson("/api/series/tadc.json")).slug, "tadc"); ok("series");

const eps = await getJson("/api/episodes.json");
assert.equal(eps.count, eps.results.length);
const pilot = await getJson("/api/episodes/pilot.json");
assert.ok(pilot.translations.es.synopsis.includes("Pomni"), "sinopsis en español");
assert.equal(pilot.title, "Pilot");
assert.ok(pilot.characters.length > 0 && pilot.cast.length > 0, "relaciones expandidas");
for (const c of pilot.characters) await getJson(c.url); // referencias navegables
ok(`episodios (${eps.count}) con relaciones navegables`);

const chars = await getJson("/api/characters.json");
const pomni = await getJson("/api/characters/pomni.json");
assert.equal(pomni.role, "main");
assert.ok(pomni.translations.es.description.length > 20, "falta la traducción al español");
assert.ok(!chars.results.some((c) => c.role === "minor"), "el rol minor ya no existe");
assert.equal(chars.results.find((c) => c.slug === "mannequins").role, "npc");
assert.ok(pomni.voice_actors.length > 0 && pomni.first_appearance);
// cada personaje con retrato expone su imagen real, servida tal cual
for (const c of chars.results.filter((x) => x.portrait_path)) {
  assert.ok(c.image && c.image.url === c.portrait_url, `${c.slug}: falta image`);
  assert.ok(c.image.width > 0 && c.image.height > 0 && c.image.source && c.image.credit, `${c.slug}: image incompleta`);
}
const pic = await get(pomni.image.url);
assert.match(pic.headers.get("content-type") ?? "", /^image\//);
assert.equal((await pic.arrayBuffer()).byteLength > 1000, true);
ok(`personajes (${chars.count}) con imagen`);

const cast = await getJson("/api/cast.json");
assert.ok((await getJson("/api/cast/lizzie-freeman.json")).characters.length > 0);
for (const p of cast.results.filter((x) => x.photo_path)) {
  assert.ok(p.image && p.image.url === p.photo_url && p.photo_url.startsWith("/images/cast/"), `${p.slug}: falta la foto`);
}
await get((await getJson("/api/cast/lizzie-freeman.json")).image.url);
ok(`reparto (${cast.count}) con fotos`);

const ss = await getJson("/api/sideshow.json");
assert.equal(ss.episode_count, 7); ok("/api/sideshow.json");

await get("/api/episodes/no-existe.json", 404); ok("404 en recurso inexistente");

for (const p of ["/", ...["es", "en"].flatMap((l) => ["", "episodios/", "episodios/pilot/", "personajes/", "personajes/pomni/", "reparto/", "reparto/lizzie-freeman/", "sideshow/", "api/"].map((s) => `/${l}/${s}`))]) {
  const html = await (await get(p)).text();
  assert.ok(html.includes("<title>"), `${p} sin <title>`);
}
ok("páginas del sitio");
console.log("\nTodo OK.");
