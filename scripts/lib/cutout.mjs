// Recorte de fondo blanco para retratos (JPG de TVMaze sin canal alfa).
// 1) flood-fill desde el borde sobre píxeles casi blancos  -> fondo exterior
// 2) bolsillos blancos puros encerrados y grandes          -> también fondo (p. ej. hueco entre brazo y torso)
// 3) borde suavizado (2 px) con defringe contra blanco     -> sin halo blanco sobre fondos oscuros
import sharp from "sharp";

const NEAR_WHITE = 236;   // min(r,g,b) >= esto => candidato a fondo
const PURE_WHITE = 253;   // para bolsillos encerrados
const POCKET_MIN_AREA = 0.004; // fracción mínima de la imagen para borrar un bolsillo
const BAND = 2;           // px de suavizado alrededor del recorte

const min3 = (d, o) => Math.min(d[o], d[o + 1], d[o + 2]);

/** Devuelve { data, width, height } RGBA con fondo transparente, o null si la imagen no tiene fondo blanco. */
export function cutoutWhite(rgba, width, height) {
  const n = width * height;
  const data = Buffer.from(rgba);
  const near = new Uint8Array(n);
  for (let i = 0; i < n; i++) near[i] = min3(data, i * 4) >= NEAR_WHITE ? 1 : 0;

  // ¿Tiene fondo blanco? Al menos 1 esquina casi blanca y algo de borde blanco.
  // (no exigimos todo el borde: muchos personajes tocan el marco de la imagen)
  const corner = (x, y) => near[y * width + x];
  const corners = corner(0, 0) + corner(width - 1, 0) + corner(0, height - 1) + corner(width - 1, height - 1);
  let borderTotal = 0, borderWhite = 0;
  const border = (x, y) => { borderTotal++; if (near[y * width + x]) borderWhite++; };
  for (let x = 0; x < width; x++) { border(x, 0); border(x, height - 1); }
  for (let y = 1; y < height - 1; y++) { border(0, y); border(width - 1, y); }
  if (corners < 1 || borderWhite / borderTotal < 0.1) return null;

  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  const flood = (seeds, test) => {
    let head = 0, tail = 0;
    for (const s of seeds) if (!bg[s] && test(s)) { bg[s] = 1; queue[tail++] = s; }
    while (head < tail) {
      const p = queue[head++], x = p % width, y = (p / width) | 0;
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < height - 1 ? p + width : -1]) {
        if (q >= 0 && !bg[q] && test(q)) { bg[q] = 1; queue[tail++] = q; }
      }
    }
  };

  const seeds = [];
  for (let x = 0; x < width; x++) seeds.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) seeds.push(y * width, y * width + width - 1);
  flood(seeds, (p) => near[p] === 1);

  // Bolsillos encerrados de blanco puro (componentes grandes)
  const seen = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    if (bg[s] || seen[s] || min3(data, s * 4) < PURE_WHITE) continue;
    const comp = [s]; seen[s] = 1;
    for (let i = 0; i < comp.length; i++) {
      const p = comp[i], x = p % width, y = (p / width) | 0;
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < height - 1 ? p + width : -1]) {
        if (q >= 0 && !seen[q] && !bg[q] && min3(data, q * 4) >= PURE_WHITE) { seen[q] = 1; comp.push(q); }
      }
    }
    if (comp.length / n >= POCKET_MIN_AREA) { for (const p of comp) bg[p] = 1; }
  }

  // Distancia (<= BAND) al fondo, para suavizar el borde
  let dist = new Uint8Array(n).fill(255);
  for (let i = 0; i < n; i++) if (bg[i]) dist[i] = 0;
  for (let pass = 1; pass <= BAND; pass++) {
    const next = dist.slice();
    for (let p = 0; p < n; p++) {
      if (dist[p] !== 255) continue;
      const x = p % width, y = (p / width) | 0;
      if ((x > 0 && dist[p - 1] === pass - 1) || (x < width - 1 && dist[p + 1] === pass - 1) ||
          (y > 0 && dist[p - width] === pass - 1) || (y < height - 1 && dist[p + width] === pass - 1)) next[p] = pass;
    }
    dist = next;
  }

  for (let p = 0; p < n; p++) {
    const o = p * 4;
    if (bg[p]) { data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 0; continue; }
    if (dist[p] > BAND) { data[o + 3] = 255; continue; }
    const w = Math.min(1, Math.max(0, (min3(data, o) - 185) / (255 - 185)));
    const a = Math.max(0.05, 1 - w);
    for (let c = 0; c < 3; c++) data[o + c] = Math.min(255, Math.max(0, Math.round((data[o + c] - 255 * (1 - a)) / a)));
    data[o + 3] = Math.round(255 * a);
  }
  return { data, width, height };
}

/** WebP con fondo transparente a partir de un retrato, o null si no tiene fondo blanco (escena). */
export async function cutoutToWebp(input, outPath) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const cut = cutoutWhite(data, info.width, info.height);
  if (!cut) return null;
  return sharp(cut.data, { raw: { width: cut.width, height: cut.height, channels: 4 } })
    .webp({ quality: 88, alphaQuality: 100, effort: 5 })
    .toFile(outPath);
}

/** Escribe el retrato como WebP: con alfa si tenía fondo blanco, tal cual si es una escena. */
export async function writePortraitWebp(input, outPath) {
  const cut = await cutoutToWebp(input, outPath);
  if (cut) return { info: cut, transparent: true };
  return { info: await sharp(input).webp({ quality: 85 }).toFile(outPath), transparent: false };
}
