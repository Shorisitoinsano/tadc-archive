// Verifica que todo href/src interno de dist/ apunte a un archivo existente.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const DIST = "dist";
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(DIST);
const html = files.filter((f) => extname(f) === ".html");
const broken = new Set();
let checked = 0;
for (const f of html) {
  const src = readFileSync(f, "utf8");
  for (const [, url] of src.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    checked++;
    const p = join(DIST, decodeURIComponent(url));
    const ok = existsSync(p) && (statSync(p).isFile() || existsSync(join(p, "index.html")));
    if (!ok) broken.add(`${f} -> ${url}`);
  }
}
console.log(`${html.length} páginas HTML, ${checked} enlaces internos revisados.`);
if (broken.size) { console.error(`✘ ${broken.size} rotos:\n${[...broken].join("\n")}`); process.exit(1); }
console.log("✔ Sin enlaces rotos.");
