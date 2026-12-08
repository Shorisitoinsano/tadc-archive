import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const RAW_DIR = path.join(DATA_DIR, "raw");
const IMG_ROOT = path.join(ROOT, "public", "images");

for (const sub of ["series", "episodes", "characters"]) {
  fs.mkdirSync(path.join(IMG_ROOT, sub), { recursive: true });
}

const UA = "TADC-API-bot/1.0 (proyecto fan sin fines de lucro)";
const FORCE = process.argv.includes("--force");
const lastReqByHost = new Map();

async function fetchBuffer(url) {
  const host = new URL(url).host;
  const last = lastReqByHost.get(host) || 0;
  const wait = Math.max(0, 1050 - (Date.now() - last));
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastReqByHost.set(host, Date.now());

  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1000) return null;
  return { buf, url: res.url, retrieved_at: new Date().toISOString() };
}

function loadTvmazeMaps() {
  const epImg = new Map();
  const epPath = path.join(RAW_DIR, "tvmaze_episodes.json");
  if (fs.existsSync(epPath)) {
    const eps = JSON.parse(JSON.parse(fs.readFileSync(epPath, "utf8")).body);
    for (const e of eps) {
      if (e.image?.original) epImg.set(e.number, e.image.original);
    }
  }
  return { epImg };
}

const series = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "series.json"), "utf8"));
const episodes = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "episodes.json"), "utf8"));
const characters = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "characters.json"), "utf8"));

const existingManifestPath = path.join(DATA_DIR, "images.json");
const existingById = new Map();
if (fs.existsSync(existingManifestPath) && !FORCE) {
  for (const rec of JSON.parse(fs.readFileSync(existingManifestPath, "utf8"))) {
    existingById.set(rec.id, rec);
  }
}

const { epImg: tvmEpImgs } = loadTvmazeMaps();
const manifest = [];

// 1. SERIES POSTERS
const seriesSources = {
  tadc: {
    urls: ["https://static.tvmaze.com/uploads/images/original_untouched/483/1207540.jpg"],
    source_site: "TVMaze",
    credit: "© Glitch Productions / Gooseworx",
  },
  sideshow: {
    urls: [
      "https://img.youtube.com/vi/9LxtGUJ-M2o/maxresdefault.jpg",
      "https://img.youtube.com/vi/9LxtGUJ-M2o/sddefault.jpg",
      "https://img.youtube.com/vi/9LxtGUJ-M2o/hqdefault.jpg",
    ],
    source_site: "YouTube (GLITCH)",
    credit: "© Glitch Productions / Gooseworx",
  },
};

for (const s of series) {
  const id = `series-${s.slug}`;
  const outPath = path.join(IMG_ROOT, "series", `${s.slug}.webp`);
  const localPath = `/images/series/${s.slug}.webp`;
  if (!FORCE && fs.existsSync(outPath) && existingById.has(id)) {
    manifest.push(existingById.get(id));
    console.log(`[skip] ${id}`);
    continue;
  }
  const cfg = seriesSources[s.slug];
  let downloaded = null;
  for (const url of cfg.urls) {
    downloaded = await fetchBuffer(url);
    if (downloaded) break;
  }
  if (!downloaded) {
    console.warn(`[warn] Failed poster for ${s.slug}`);
    s.poster_path = null;
    continue;
  }
  const info = await sharp(downloaded.buf)
    .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toFile(outPath);
  manifest.push({
    id,
    local_path: localPath,
    original_url: downloaded.url,
    source_site: cfg.source_site,
    credit: cfg.credit,
    width: info.width,
    height: info.height,
    retrieved_at: downloaded.retrieved_at,
  });
  console.log(`[ok] ${id} (${info.width}x${info.height})`);
}

// 2. EPISODE COVERS (1280x720) AND THUMBNAILS (640x360)
for (const ep of episodes) {
  if (ep.status !== "released" || !ep.youtube_id) continue;

  const coverId = `episode-${ep.id}`;
  const thumbId = `episode-${ep.id}-sm`;
  const coverOut = path.join(IMG_ROOT, "episodes", `${ep.id}.webp`);
  const thumbOut = path.join(IMG_ROOT, "episodes", `${ep.id}_sm.webp`);

  if (!FORCE && fs.existsSync(coverOut) && fs.existsSync(thumbOut) && existingById.has(coverId) && existingById.has(thumbId)) {
    manifest.push(existingById.get(coverId), existingById.get(thumbId));
    console.log(`[skip] ${coverId}`);
    continue;
  }

  const candidates = [
    { url: `https://img.youtube.com/vi/${ep.youtube_id}/maxresdefault.jpg`, site: "YouTube" },
    { url: `https://img.youtube.com/vi/${ep.youtube_id}/sddefault.jpg`, site: "YouTube" },
    { url: `https://img.youtube.com/vi/${ep.youtube_id}/hqdefault.jpg`, site: "YouTube" },
  ];
  if (ep.series === "main" && tvmEpImgs.has(ep.number)) {
    candidates.push({ url: tvmEpImgs.get(ep.number), site: "TVMaze" });
  }

  let picked = null;
  for (const c of candidates) {
    const dl = await fetchBuffer(c.url);
    if (!dl) continue;
    try {
      const meta = await sharp(dl.buf).metadata();
      if ((meta.width || 0) >= 480) {
        picked = { ...dl, site: c.site };
        break;
      }
    } catch {
      // try next fallback
    }
  }

  if (!picked) {
    console.warn(`[warn] No valid thumbnail for episode ${ep.id}`);
    ep.cover_path = null;
    ep.thumbnail_path = null;
    continue;
  }

  const credit =
    ep.slug === "the-amazing-digital-flipnote"
      ? "© raxdflipnote (fan animation) / Original characters © Glitch Productions / Gooseworx"
      : "© Glitch Productions / Gooseworx";

  const coverInfo = await sharp(picked.buf)
    .resize(1280, 720, { fit: "cover", position: "centre" })
    .webp({ quality: 84 })
    .toFile(coverOut);

  const thumbInfo = await sharp(picked.buf)
    .resize(640, 360, { fit: "cover", position: "centre" })
    .webp({ quality: 82 })
    .toFile(thumbOut);

  manifest.push(
    {
      id: coverId,
      local_path: `/images/episodes/${ep.id}.webp`,
      original_url: picked.url,
      source_site: picked.site,
      credit,
      width: coverInfo.width,
      height: coverInfo.height,
      retrieved_at: picked.retrieved_at,
    },
    {
      id: thumbId,
      local_path: `/images/episodes/${ep.id}_sm.webp`,
      original_url: picked.url,
      source_site: picked.site,
      credit,
      width: thumbInfo.width,
      height: thumbInfo.height,
      retrieved_at: picked.retrieved_at,
    }
  );
  console.log(`[ok] ${coverId} (${coverInfo.width}x${coverInfo.height} & ${thumbInfo.width}x${thumbInfo.height}) from ${picked.site}`);
}

// 3. CHARACTER PORTRAITS — se usan tal cual los renders de la carpeta P2 (data/images.json los registra).
// Este paso NO descarga, recorta ni recodifica retratos: solo comprueba que cada uno exista y esté registrado.
const registered = new Map(JSON.parse(fs.readFileSync(existingManifestPath, "utf8")).map((r) => [r.id, r]));
for (const ch of characters) {
  if (!ch.portrait_path) continue;
  const id = `character-${ch.id}`;
  const file = path.join(IMG_ROOT, ch.portrait_path);
  if (!fs.existsSync(file) || !registered.has(id)) {
    console.warn(`[warn] Retrato sin archivo o sin registro: ${ch.id} (${ch.name})`);
    continue;
  }
  manifest.push(registered.get(id));
}

// Las fotos del reparto (cast-*) se registran aparte y se conservan tal cual.
for (const rec of registered.values()) if (rec.id.startsWith("cast-")) manifest.push(rec);

fs.writeFileSync(path.join(DATA_DIR, "series.json"), JSON.stringify(series, null, 2) + "\n", "utf8");
fs.writeFileSync(path.join(DATA_DIR, "episodes.json"), JSON.stringify(episodes, null, 2) + "\n", "utf8");
fs.writeFileSync(path.join(DATA_DIR, "characters.json"), JSON.stringify(characters, null, 2) + "\n", "utf8");
fs.writeFileSync(existingManifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");

console.log(`\nImages pipeline finished! Total entries in data/images.json: ${manifest.length}`);
