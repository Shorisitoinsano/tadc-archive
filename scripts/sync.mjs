import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { politeFetch } from "./crawl.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA_DIR = path.join(ROOT, "data");

/**
 * Re-runnable sync command (`npm run sync`).
 * 1. Refreshes upstream structured sources (TVMaze, Wikipedia, Fandom Sideshow & Episode Guide).
 * 2. Detects newly released SIDESHOW episodes (from TVMaze or Fandom Wiki pages) and updates:
 *    - status: "upcoming" -> "released"
 *    - title, air_date, runtime_minutes, youtube_id, youtube_url, thumbnail_path, cover_path
 *    - series "sideshow" status: "upcoming" -> "ongoing" (or "ended" once all 7 are released)
 * 3. Downloads any newly available episode thumbnails via `scripts/images.mjs`.
 * 4. Runs strict Zod + referential integrity + image file validation via `scripts/validate.mjs --check-images`.
 */
async function syncSideshow() {
  console.log("=== [sync] Refreshing upstream sources for SIDESHOW ===");
  const tvmSearch = await politeFetch(
    "https://api.tvmaze.com/search/shows?q=amazing%20digital%20circus%20sideshow",
    "tvmaze_sideshow_search.json",
    { force: true }
  );
  const fandomSideshow = await politeFetch(
    "https://tadc.fandom.com/api.php?action=query&titles=The_Amazing_Digital_Circus:_Sideshow|Episode_Guide&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2",
    "fandom_sideshow_sync.json",
    { force: true }
  );

  const episodesPath = path.join(DATA_DIR, "episodes.json");
  const seriesPath = path.join(DATA_DIR, "series.json");
  const episodes = JSON.parse(fs.readFileSync(episodesPath, "utf8"));
  const series = JSON.parse(fs.readFileSync(seriesPath, "utf8"));

  let updatedCount = 0;

  // Check if TVMaze now lists a dedicated Sideshow show
  let tvmSideshowEpisodes = [];
  try {
    const matches = JSON.parse(tvmSearch.body || "[]");
    const hit = matches.find((m) => /sideshow/i.test(m.show?.name || ""));
    if (hit?.show?.id) {
      const epRes = await politeFetch(
        `https://api.tvmaze.com/shows/${hit.show.id}/episodes`,
        "tvmaze_sideshow_episodes.json",
        { force: true }
      );
      tvmSideshowEpisodes = JSON.parse(epRes.body || "[]");
      console.log(`[sync] Found TVMaze Sideshow show #${hit.show.id} with ${tvmSideshowEpisodes.length} episode(s).`);
    }
  } catch (err) {
    console.warn("[sync] TVMaze sideshow parse warning:", err.message);
  }

  // Also inspect Fandom Episode Guide / Sideshow wikitext for newly published YouTube IDs
  const fandomPages = JSON.parse(fandomSideshow.body || "{}").query?.pages || [];
  const combinedWikiText = fandomPages.map((p) => p.revisions?.[0]?.slots?.main?.content || "").join("\n");
  const todayIso = new Date().toISOString().slice(0, 10);

  for (const ep of episodes) {
    if (ep.series !== "sideshow" || ep.status === "released") continue;

    const tvmMatch = tvmSideshowEpisodes.find((t) => t.number === ep.number);
    // Look for a wiki link / YouTube URL near "Sideshow" episode number if TVMaze has released info
    const ytMatch = combinedWikiText.match(
      new RegExp(`Sideshow[^\\n]{0,120}(?:Ep(?:isode)?\\s*${ep.number})[^\\n]{0,200}(?:youtu\\.be\\/|watch\\?v=)([A-Za-z0-9_-]{11})`, "i")
    );

    const airDate = tvmMatch?.airdate || ep.air_date;
    const ytId = ytMatch?.[1] || null;
    const isReleasedNow = Boolean(ytId && airDate && airDate <= todayIso);

    if (isReleasedNow) {
      ep.status = "released";
      ep.title = tvmMatch?.name || ep.title || `Sideshow Episode ${ep.number}`;
      ep.air_date = airDate;
      ep.runtime_minutes = tvmMatch?.runtime || ep.runtime_minutes || 10;
      ep.youtube_id = ytId;
      ep.youtube_url = `https://www.youtube.com/watch?v=${ytId}`;
      ep.thumbnail_path = `/episodes/${ep.id}_sm.webp`;
      ep.cover_path = `/episodes/${ep.id}.webp`;
      if (tvmMatch?.summary) {
        ep.synopsis = tvmMatch.summary.replace(/<[^>]+>/g, "").trim();
      }
      ep.sources.push({
        url: ep.youtube_url,
        retrieved_at: new Date().toISOString(),
        license: "All Rights Reserved (GLITCH Productions / YouTube)",
      });
      updatedCount++;
      console.log(`[sync] Detected newly released SIDESHOW Ep ${ep.number}: "${ep.title}" (${ytId})`);
    }
  }

  // Update SIDESHOW series status based on released episodes
  const sideshowEps = episodes.filter((e) => e.series === "sideshow");
  const releasedSideshow = sideshowEps.filter((e) => e.status === "released");
  const sideshowSeries = series.find((s) => s.slug === "sideshow");
  if (sideshowSeries) {
    if (releasedSideshow.length === sideshowEps.length) {
      sideshowSeries.status = "ended";
      sideshowSeries.last_aired = releasedSideshow[releasedSideshow.length - 1].air_date;
    } else if (releasedSideshow.length > 0) {
      sideshowSeries.status = "ongoing";
    } else {
      sideshowSeries.status = "upcoming";
    }
  }

  fs.writeFileSync(episodesPath, JSON.stringify(episodes, null, 2) + "\n", "utf8");
  fs.writeFileSync(seriesPath, JSON.stringify(series, null, 2) + "\n", "utf8");

  console.log(`[sync] SIDESHOW episodes transitioned to released: ${updatedCount} (total released: ${releasedSideshow.length}/${sideshowEps.length})`);

  // Fetch any missing images (will skip existing ones) and run strict validation
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "images.mjs")], { stdio: "inherit" });
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "validate.mjs"), "--check-images"], { stdio: "inherit" });
}

await syncSideshow();
