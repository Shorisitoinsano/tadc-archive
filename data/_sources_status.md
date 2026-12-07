# Sources Status & Crawl Compliance Log

Last updated: 2026-12-07

| Source | Domain | `robots.txt` Check | Status | Notes |
|---|---|---|---|---|
| TADC Fandom Wiki (MediaWiki API) | `tadc.fandom.com/api.php` | `/robots.txt` returned HTTP 403 (WAF); `/api.php` returned HTTP 200 | **Active (Primary Wiki)** | Content licensed under CC BY-SA 3.0. Polite User-Agent + ≤1 req/s + disk cache in `data/raw/`. Note: `static.wikia.nocookie.net` image CDN rejected automated bot requests, so character portraits fell back cleanly to TVMaze (`static.tvmaze.com`), yielding 29/32 portraits; 3 minor/unlisted characters (`Scratch`, `Gloinks`, `Mannequins`) were left with `portrait_path: null`. |
| TVMaze Public REST API | `api.tvmaze.com` | `/robots.txt` returned HTTP 404 (no restrictions); API returned HTTP 200 | **Active (Primary Structured API)** | Show ID `72128` (`The Amazing Digital Circus`). Externals: TVDB `440853`, IMDb `tt27610198`. CC BY-SA. |
| English Wikipedia API | `en.wikipedia.org/w/api.php` | HTTP 200 — API permitted for polite bots with identifiable User-Agent | **Active (Cross-validation)** | Page `The Amazing Digital Circus` (last touched 2026-12-07). CC BY-SA 4.0. |
| YouTube (Glitch Official) | `www.youtube.com` / `img.youtube.com` | HTTP 200 — **Disallows** `/feeds/videos.xml`, `/api/`, `/results`, `/youtubei/`; **Allows** `/watch`, `/playlist`, `/oembed` | **Active (Primary Authority via oEmbed & official pages)** | Did NOT crawl `/feeds/videos.xml` after verifying `robots.txt` disallow rule (single initial probe discarded). Verified via `/oembed`, `img.youtube.com` thumbnails, and browser verification of Glitch official playlist/videos. |
| Glitch Productions Official Site | `www.glitchprod.com` | HTTP 200 — Allows `User-agent: *` | **Active (Cross-validation)** | Used to confirm official series details and Sideshow announcement. |
| Netflix | `www.netflix.com` | HTTP 200 — `User-agent: * Disallow: /` | **Skipped for automated crawling** | Respected `robots.txt`. Cross-checked Netflix Episode 9 title via web search/secondary references only. |
| TheTVDB | `thetvdb.com` | HTTP 200 — `Disallow: /api/` | **Not scraped directly** | Cross-referenced via TVMaze `externals.thetvdb = 440853` and web search. |
| IMDb | `www.imdb.com` | HTTP 200 — restricts non-search crawlers | **Not scraped directly** | Cross-referenced via TVMaze `externals.imdb = tt27610198` and web search. |
