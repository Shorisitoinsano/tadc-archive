import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const PUBLIC_IMAGES = path.join(ROOT, "public", "images");
const CHECK_IMAGES = process.argv.includes("--check-images");

const SourceRefSchema = z.object({
  url: z.string().url(),
  retrieved_at: z.string().datetime(),
  license: z.string().nullable().optional(),
});

const SeriesSchema = z.object({
  id: z.number().int().positive(),
  slug: z.string().min(1),
  name: z.string().min(1),
  status: z.enum(["ended", "upcoming", "ongoing"]),
  first_aired: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  last_aired: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  creator: z.string().min(1),
  studio: z.string().min(1),
  platforms: z.array(z.string().min(1)).min(1),
  episode_count: z.number().int().positive(),
  description: z.string().min(10),
  poster_path: z.string().startsWith("/").nullable(),
  sources: z.array(SourceRefSchema).min(1),
});

const EpisodeSchema = z
  .object({
    id: z.number().int().positive(),
    series: z.enum(["main", "sideshow", "special"]),
    season: z.number().int().positive().nullable(),
    number: z.number().int().positive(),
    slug: z.string().min(1),
    title: z.string().min(1).nullable(),
    air_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    runtime_minutes: z.number().int().positive().nullable(),
    synopsis: z.string().min(1).nullable(),
    director: z.string().min(1).nullable(),
    writer: z.string().min(1).nullable(),
    youtube_id: z.string().regex(/^[A-Za-z0-9_-]{11}$/).nullable(),
    youtube_url: z.string().url().nullable(),
    netflix_url: z.string().url().nullable(),
    status: z.enum(["released", "upcoming"]),
    thumbnail_path: z.string().startsWith("/").nullable(),
    cover_path: z.string().startsWith("/").nullable(),
    character_ids: z.array(z.number().int().positive()),
    cast_ids: z.array(z.number().int().positive()),
    sources: z.array(SourceRefSchema).min(1),
  })
  .superRefine((ep, ctx) => {
    if (ep.status === "released") {
      if (!ep.title) ctx.addIssue({ code: "custom", path: ["title"], message: "Released episode must have title" });
      if (!ep.air_date) ctx.addIssue({ code: "custom", path: ["air_date"], message: "Released episode must have air_date" });
      if (!ep.youtube_id || !ep.youtube_url) {
        ctx.addIssue({ code: "custom", path: ["youtube_id"], message: "Released episode must have youtube_id and youtube_url" });
      }
    }
    if (ep.status === "upcoming" && ep.youtube_id !== null) {
      ctx.addIssue({ code: "custom", path: ["youtube_id"], message: "Upcoming episode must not have youtube_id" });
    }
  });

const CharacterSchema = z.object({
  id: z.number().int().positive(),
  slug: z.string().min(1),
  name: z.string().min(1),
  aliases: z.array(z.string().min(1)),
  species_or_type: z.string().min(1).nullable(),
  role: z.enum(["main", "supporting", "antagonist", "npc"]),
  status: z.string().min(1),
  description: z.string().min(10),
  first_appearance_episode_id: z.number().int().positive().nullable(),
  episode_ids: z.array(z.number().int().positive()),
  voice_actor_ids: z.array(z.number().int().positive()),
  portrait_path: z.string().startsWith("/").nullable(),
  phrases: z.array(
    z.string().refine((s) => s.trim().split(/\s+/).length <= 10, {
      message: "Each phrase must be at most 10 words",
    })
  ),
  sources: z.array(SourceRefSchema).min(1),
});

const PersonSchema = z.object({
  id: z.number().int().positive(),
  slug: z.string().min(1),
  name: z.string().min(1),
  roles: z.array(z.string().min(1)).min(1),
  character_ids: z.array(z.number().int().positive()),
  episode_ids: z.array(z.number().int().positive()),
  photo_path: z.string().startsWith("/").nullable(),
  sources: z.array(SourceRefSchema).min(1),
});

const ImageRecordSchema = z.object({
  id: z.string().min(1),
  local_path: z.string().startsWith("/"),
  original_url: z.string().url().or(z.literal("")),
  source_site: z.string().min(1),
  credit: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  retrieved_at: z.string().datetime(),
});

const errors = [];
const loadJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), "utf8"));

const series = loadJson("series.json");
const episodes = loadJson("episodes.json");
const characters = loadJson("characters.json");
const cast = loadJson("cast.json");

function validateList(name, items, schema) {
  const ids = new Set();
  const slugs = new Set();
  for (const item of items) {
    const res = schema.safeParse(item);
    if (!res.success) {
      errors.push(`[${name}#${item?.id ?? "?"}] ${res.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    }
    if (ids.has(item.id)) errors.push(`[${name}] Duplicate id: ${item.id}`);
    ids.add(item.id);
    if (item.slug) {
      if (slugs.has(item.slug)) errors.push(`[${name}] Duplicate slug: ${item.slug}`);
      slugs.add(item.slug);
    }
  }
}

validateList("series", series, SeriesSchema);
validateList("episodes", episodes, EpisodeSchema);
validateList("characters", characters, CharacterSchema);
validateList("cast", cast, PersonSchema);

const epById = new Map(episodes.map((e) => [e.id, e]));
const charById = new Map(characters.map((c) => [c.id, c]));
const castById = new Map(cast.map((p) => [p.id, p]));

// Cross-reference & orphan ID checks
for (const ep of episodes) {
  for (const cid of ep.character_ids) {
    const ch = charById.get(cid);
    if (!ch) errors.push(`Episode ${ep.id} references orphan character_id ${cid}`);
    else if (!ch.episode_ids.includes(ep.id)) {
      errors.push(`Bidirectional mismatch: Episode ${ep.id} lists Character ${cid}, but Character ${cid} does not list Episode ${ep.id}`);
    }
  }
  for (const pid of ep.cast_ids) {
    const person = castById.get(pid);
    if (!person) errors.push(`Episode ${ep.id} references orphan cast_id ${pid}`);
    else if (!person.episode_ids.includes(ep.id)) {
      errors.push(`Bidirectional mismatch: Episode ${ep.id} lists Cast ${pid}, but Cast ${pid} does not list Episode ${ep.id}`);
    }
  }
}

for (const ch of characters) {
  if (ch.first_appearance_episode_id !== null && !epById.has(ch.first_appearance_episode_id)) {
    errors.push(`Character ${ch.id} references orphan first_appearance_episode_id ${ch.first_appearance_episode_id}`);
  }
  for (const eid of ch.episode_ids) {
    const ep = epById.get(eid);
    if (!ep) errors.push(`Character ${ch.id} references orphan episode_id ${eid}`);
    else if (!ep.character_ids.includes(ch.id)) {
      errors.push(`Bidirectional mismatch: Character ${ch.id} lists Episode ${eid}, but Episode ${eid} does not list Character ${ch.id}`);
    }
  }
  for (const pid of ch.voice_actor_ids) {
    const person = castById.get(pid);
    if (!person) errors.push(`Character ${ch.id} references orphan voice_actor_id ${pid}`);
    else if (!person.character_ids.includes(ch.id)) {
      errors.push(`Bidirectional mismatch: Character ${ch.id} lists VA ${pid}, but Cast ${pid} does not list Character ${ch.id}`);
    }
  }
}

for (const p of cast) {
  for (const cid of p.character_ids) {
    const ch = charById.get(cid);
    if (!ch) errors.push(`Cast ${p.id} references orphan character_id ${cid}`);
    else if (!ch.voice_actor_ids.includes(p.id)) {
      errors.push(`Bidirectional mismatch: Cast ${p.id} lists Character ${cid}, but Character ${cid} does not list VA ${p.id}`);
    }
  }
  for (const eid of p.episode_ids) {
    const ep = epById.get(eid);
    if (!ep) errors.push(`Cast ${p.id} references orphan episode_id ${eid}`);
    else if (!ep.cast_ids.includes(p.id)) {
      errors.push(`Bidirectional mismatch: Cast ${p.id} lists Episode ${eid}, but Episode ${eid} does not list Cast ${p.id}`);
    }
  }
}

// Check required main characters exist
const requiredChars = ["Pomni", "Ragatha", "Jax", "Gangle", "Zooble", "Kinger", "Caine", "Bubble", "Gummigoo"];
for (const name of requiredChars) {
  if (!characters.some((c) => c.name === name)) {
    errors.push(`Missing required character: ${name}`);
  }
}

// Traducciones al español (data/i18n/es.json): cada texto del sitio debe tener su versión
const es = loadJson("i18n/es.json");
for (const sr of series) if (!es.series?.[sr.slug]?.description) errors.push(`Falta traducción de la serie ${sr.slug}`);
for (const ep of episodes) if (ep.synopsis && !es.episodes?.[ep.slug]?.synopsis) errors.push(`Falta traducción de la sinopsis de ${ep.slug}`);
for (const c of characters) {
  const tr = es.characters?.[c.slug];
  if (!tr?.description || !tr?.species_or_type) { errors.push(`Falta traducción del personaje ${c.slug}`); continue; }
  if (tr.phrases.length !== c.phrases.length) errors.push(`Frases traducidas de ${c.slug}: ${tr.phrases.length} de ${c.phrases.length}`);
  if (tr.aliases && tr.aliases.length !== c.aliases.length) errors.push(`Alias traducidos de ${c.slug} no coinciden`);
}

// Check image files & images.json if requested or if images.json exists
const imagesManifestPath = path.join(DATA_DIR, "images.json");
if (CHECK_IMAGES || fs.existsSync(imagesManifestPath)) {
  if (!fs.existsSync(imagesManifestPath)) {
    errors.push("Missing data/images.json");
  } else {
    const images = loadJson("images.json");
    validateList("images", images, ImageRecordSchema);
    const byLocalPath = new Set(images.map((i) => i.local_path));

    const checkRef = (label, relPath) => {
      if (!relPath) return;
      const diskPath = path.join(PUBLIC_IMAGES, relPath.replace(/^\//, ""));
      if (!fs.existsSync(diskPath)) errors.push(`Missing image file on disk for ${label}: ${diskPath}`);
      if (!byLocalPath.has(`/images${relPath}`) && !byLocalPath.has(relPath)) {
        errors.push(`Image not registered in data/images.json for ${label}: ${relPath}`);
      }
    };

    for (const s of series) checkRef(`series:${s.slug}`, s.poster_path);
    for (const ep of episodes) {
      if (ep.status === "released") {
        if (!ep.thumbnail_path || !ep.cover_path) errors.push(`Released episode ${ep.id} missing thumbnail_path or cover_path`);
      }
      checkRef(`episode:${ep.id}:thumb`, ep.thumbnail_path);
      checkRef(`episode:${ep.id}:cover`, ep.cover_path);
    }
    for (const ch of characters) checkRef(`character:${ch.id}`, ch.portrait_path);
  }
}

if (errors.length > 0) {
  console.error(`VALIDATION FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

console.log(
  `VALIDATION PASSED! Series=${series.length}, Episodes=${episodes.length}, Characters=${characters.length}, Cast=${cast.length}` +
    (fs.existsSync(imagesManifestPath) ? `, Images=${loadJson("images.json").length}` : "")
);
