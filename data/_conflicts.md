# Data Conflicts & Resolution Log

Last updated: 2026-12-07  
Authority hierarchy used: **Primary source (GLITCH official YouTube / Gooseworx / Netflix) > Structured TV APIs (TVMaze / TheTVDB) > Wikis (Wikipedia EN / TADC Fandom Wiki) > Third-party press**.

---

## 1. Episode 9 Title: `"Remember"` vs. `"The Last Act"`
- **Conflict:** Several third-party articles and informal episode lists refer to Episode 9 as `"The Last Act"`, whereas other sources list it as `"Remember"`.
- **Sources compared:**
  - **GLITCH Official YouTube Channel (Primary):** Video `PVy-bcTsO8A` is titled `THE AMAZING DIGITAL CIRCUS - Ep 9: Remember` (uploaded `2026-06-19`, runtime `58:08`).
  - **TVMaze API (`shows/72128/episodes`):** Lists S1E9 as `"Remember"`, airdate `2026-06-19`, runtime `58` min.
  - **Wikipedia (EN) & TADC Fandom Wiki:** Confirm Episode 9 is officially titled `"Remember"` on YouTube and Netflix. `"The Amazing Digital Circus: The Last Act"` was the **limited theatrical compilation event** (June 4–18, 2026 in select theaters) combining Episode 8 (`"hjsakldfhl"`) and Episode 9 (`"Remember"`).
- **Resolution:** Episode 9 `title` is set to **`"Remember"`** (primary source authority). The theatrical event `"The Last Act"` is noted in the Episode 9 synopsis.

## 2. Episode 2 Title Punctuation: `"Candy Carrier Chaos!"` vs. `"Candy Carrier Chaos"`
- **Conflict:** TVMaze omits the trailing exclamation mark (`"Candy Carrier Chaos"`), while GLITCH's official YouTube upload, Wikipedia, and TADC Fandom Wiki include it (`"Candy Carrier Chaos!"`).
- **Sources compared:**
  - **GLITCH Official YouTube (`4ofJpOEXrZs`):** `THE AMAZING DIGITAL CIRCUS - Ep 2: Candy Carrier Chaos!`
  - **TVMaze API:** `Candy Carrier Chaos`
  - **Wikipedia (EN) & Fandom Wiki:** `Candy Carrier Chaos!`
- **Resolution:** Set to **`"Candy Carrier Chaos!"`** per the primary YouTube title.

## 3. Episode 3 Title Capitalization: `"The Mystery of Mildenhall Manor"` vs. `"The Mystery Of Mildenhall Manor"`
- **Conflict:** GLITCH's YouTube video title and Fandom page capitalize `"Of"` (`The Mystery Of Mildenhall Manor`), while TVMaze and Wikipedia use standard title case (`The Mystery of Mildenhall Manor`).
- **Resolution:** Set to **`"The Mystery of Mildenhall Manor"`** (standard title case matching TVMaze & Wikipedia), while preserving the official YouTube URL (`bKjfw77cxeQ`).

## 4. Episode 8 & 9 Air Dates: Theatrical Screening vs. Public Release
- **Conflict:** Episode 9 (`"Remember"`) screened theatrically alongside Episode 8 (`"hjsakldfhl"`) as *The Last Act* from June 4–18, 2026 in select countries, before its global YouTube and Netflix release on June 19, 2026. Similarly, Episodes 2 and 4 had brief advance screenings in Japan (April 25, 2024 and 8 hours early on December 13, 2024).
- **Resolution:** `air_date` uses the **global YouTube premiere date** (`2024-05-03` for Ep 2, `2026-06-19` for Ep 9), matching TVMaze, Wikipedia, and GLITCH's official YouTube channel publish timestamps.

## 5. `"The Amazing Digital Flipnote"` Official vs. Fan-Made Status
- **Conflict:** Often grouped informally with TADC shorts because it features Caine's official voice actor, Alex Rochon.
- **Sources compared:**
  - **YouTube Primary Check (`7VNra58cOVk`):** Published on `2024-07-12` by independent creator **`raxdflipnote`** (`@raxdflipnote`), NOT by GLITCH Productions (`@GLITCH`).
  - **TADC Fandom Wiki:** Does not list it as a GLITCH-produced episode/video.
- **Resolution:** Included under `series: "special"` for completeness as requested, with its `synopsis` and `director`/`writer` (`raxdflipnote`) explicitly noting that it is a fan-made animation featuring official Caine voice actor Alex Rochon.

## 6. Character & Voice Actor Spelling Discrepancies (TVMaze vs. Wikipedia / Fandom)
| Entity | TVMaze Spelling | Wikipedia / Fandom Spelling | Resolution |
|---|---|---|---|
| **Gummigoo** | `Gumigoo` | `Gummigoo` | **`Gummigoo`** (confirmed by official GLITCH credits/merch, Wikipedia, Fandom) |
| **Ribbit VA** | `Syke Redden` | `Skye Redden` | **`Skye Redden`** (confirmed by actor's verified social handle `@SkyeReddenVO`, Wikipedia, Fandom) |
| **Abel VA** | `John Winfield` | `John Whinfield` | **`John Whinfield`** (confirmed by Wikipedia, Behind The Voice Actors, Fandom) |
| **Orbsman VA** | `Bembo Davis` | `Benjamin Davis` (Wikipedia) / `Bembo Davis` (Fandom & TVMaze) | **`Bembo Davis`** (credited handle used in TVMaze & Fandom; alias `Benjamin Davis` noted) |
| **Evil Kinger** | `Coach Dictator` | `Coach Dictatorer` | Grouped under **`Evil Big Tops`** (with both names noted in aliases) |

## 7. SIDESHOW Unannounced Episode Metadata
- **Status as of 2026-12-07:** Only the announcement/teaser video (`9LxtGUJ-M2o`, released `2026-12-04`) exists. Confirmed across GLITCH YouTube, Wikipedia (EN), Anime Superhero News, and TADC Fandom Wiki: 7 canonical episodes, ~10+ min each, written and directed by **Sel** with **Gooseworx** as creative supervisor, Episode 1 premiering **2026-12-11** on YouTube.
- **Resolution:** All 7 SIDESHOW episodes are stored with `status: "upcoming"` and all unannounced fields (`title`, `synopsis`, `runtime_minutes`, `youtube_id`, `youtube_url`, `thumbnail_path`, `cover_path`, and `air_date` for Ep 2–7) explicitly set to `null`.
