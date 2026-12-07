// Recorte de fondo blanco para retratos (JPG de TVMaze sin canal alfa).
// 1) flood-fill desde el borde sobre píxeles casi blancos  -> fondo exterior
// 2) bolsillos blancos puros encerrados y grandes          -> también fondo (p. ej. hueco entre brazo y torso)
// 3) borde suavizado (2 px) con defringe contra blanco     -> sin halo blanco sobre fondos oscuros
import sharp from "sharp";

const NEAR_WHITE = 236;   // min(r,g,b) >= esto => candidato a fondo
const PURE_WHITE = 253;   // para bolsillos encerrados
const POCKET_MIN_AREA = 0.004; // fracción mínima de la imagen para borrar un bolsillo
const BAND = 3;           // capas de borde que se descontaminan
const EDGE_ALPHA = [140, 215, 250]; // opacidad de las capas 1..BAND (borde suave sin halo)
const HALO_MIN = 205;     // min(r,g,b) mínimo para considerar un píxel de borde como halo
const HALO_CHROMA = 30;   // diferencia máxima max-min (halo = casi gris/blanco)
const HALO_PASSES = 3;    // px de halo que se pueden erosionar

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

  const nb4 = (p) => {
    const x = p % width, y = (p / width) | 0, out = [];
    if (x > 0) out.push(p - 1);
    if (x < width - 1) out.push(p + 1);
    if (y > 0) out.push(p - width);
    if (y < height - 1) out.push(p + width);
    return out;
  };

  // Erosiona el halo JPEG: píxeles claros y neutros (casi blancos/grises) pegados al fondo pasan a fondo.
  // Un píxel con color (rosado, menta…) o muy oscuro se conserva, así no se comen rasgos pálidos del personaje.
  const isHalo = (p) => {
    const o = p * 4, mn = min3(data, o), mx = Math.max(data[o], data[o + 1], data[o + 2]);
    return mn >= HALO_MIN && mx - mn <= HALO_CHROMA;
  };
  for (let pass = 0; pass < HALO_PASSES; pass++) {
    const eat = [];
    for (let p = 0; p < n; p++) {
      if (bg[p] || !isHalo(p)) continue;
      if (nb4(p).some((q) => bg[q])) eat.push(p);
    }
    for (const p of eat) bg[p] = 1;
  }

  // Capas de distancia al fondo: 1 = pegado al fondo, hasta BAND
  const layer = new Uint8Array(n).fill(255);
  let frontier = [];
  for (let p = 0; p < n; p++) if (bg[p]) { layer[p] = 0; frontier.push(p); }
  for (let L = 1; L <= BAND; L++) {
    const next = [];
    for (const p of frontier) for (const q of nb4(p)) if (layer[q] === 255) { layer[q] = L; next.push(q); }
    frontier = next;
  }

  // Descontaminación: el color de las capas exteriores se toma de píxeles más internos (sin mezcla con blanco)
  for (let L = BAND; L >= 1; L--) {
    const updates = [];
    for (let p = 0; p < n; p++) {
      if (layer[p] !== L) continue;
      const x = p % width, y = (p / width) | 0;
      let r = 0, g = 0, b = 0, c = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
        const q = yy * width + xx;
        if (layer[q] > L && layer[q] !== 255 + 0 && !bg[q]) { const o = q * 4; r += data[o]; g += data[o + 1]; b += data[o + 2]; c++; }
        else if (layer[q] === 255) { const o = q * 4; r += data[o]; g += data[o + 1]; b += data[o + 2]; c++; }
      }
      if (c) updates.push([p, r / c, g / c, b / c]);
    }
    for (const [p, r, g, b] of updates) { const o = p * 4; data[o] = r; data[o + 1] = g; data[o + 2] = b; }
  }

  for (let p = 0; p < n; p++) {
    const o = p * 4;
    if (bg[p]) { data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 0; continue; }
    data[o + 3] = layer[p] <= BAND ? EDGE_ALPHA[layer[p] - 1] : 255;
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
