// Recorta el fondo blanco de los retratos ya descargados (idempotente: omite los que ya tienen alfa).
// Uso: npm run cutout
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { cutoutToWebp } from "./lib/cutout.mjs";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "images", "characters");
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".webp")).sort((a, b) => parseInt(a) - parseInt(b))) {
  const file = path.join(DIR, f);
  const buf = fs.readFileSync(file);
  const meta = await sharp(buf).metadata();
  if (meta.hasAlpha) { console.log(`[skip] ${f} ya tiene transparencia`); continue; }
  const tmp = `${file}.tmp`;
  const done = await cutoutToWebp(buf, tmp);
  if (!done) { console.log(`[escena] ${f} (fondo de escena, se conserva intacta)`); continue; }
  fs.renameSync(tmp, file);
  console.log(`[ok] ${f} -> fondo transparente`);
}
