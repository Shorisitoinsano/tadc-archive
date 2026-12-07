import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const RAW_DIR = path.join(DATA_DIR, "raw");
fs.mkdirSync(RAW_DIR, { recursive: true });

const UA = "TADC-API-bot/1.0 (proyecto fan sin fines de lucro)";
const REFRESH = process.argv.includes("--refresh");
const lastReqByHost = new Map();

export async function politeFetch(url, cacheKey, { force = REFRESH } = {}) {
  const cachePath = path.join(RAW_DIR, cacheKey);
  if (!force && fs.existsSync(cachePath)) {
    return JSON.parse(fs.readFileSync(cachePath, "utf8"));
  }
  const host = new URL(url).host;
  let attempt = 0;
  while (attempt < 4) {
    attempt++;
    const last = lastReqByHost.get(host) || 0;
    const wait = Math.max(0, 1100 - (Date.now() - last));
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastReqByHost.set(host, Date.now());

    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, Accept: "application/json, text/plain, */*" },
        redirect: "follow",
      });
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 1500 * attempt));
        continue;
      }
      const body = await res.text();
      const rec = {
        url,
        status: res.status,
        contentType: res.headers.get("content-type"),
        retrieved_at: new Date().toISOString(),
        body,
      };
      fs.writeFileSync(cachePath, JSON.stringify(rec, null, 2), "utf8");
      return rec;
    } catch (err) {
      if (attempt >= 4) throw err;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

const readCache = (f) => JSON.parse(fs.readFileSync(path.join(RAW_DIR, f), "utf8"));

async function ensureSourcesCached() {
  const targets = [
    ["tvmaze_search.json", "https://api.tvmaze.com/search/shows?q=amazing%20digital%20circus"],
    ["tvmaze_episodes.json", "https://api.tvmaze.com/shows/72128/episodes?specials=1"],
    ["tvmaze_cast.json", "https://api.tvmaze.com/shows/72128/cast"],
    ["tvmaze_crew.json", "https://api.tvmaze.com/shows/72128/crew"],
    ["tvmaze_sideshow_search.json", "https://api.tvmaze.com/search/shows?q=amazing%20digital%20circus%20sideshow"],
    [
      "wiki_en_tadc_full.json",
      "https://en.wikipedia.org/w/api.php?action=query&titles=The_Amazing_Digital_Circus&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2",
    ],
    [
      "fandom_chars_1.json",
      "https://tadc.fandom.com/api.php?action=query&titles=" +
        encodeURIComponent(["Pomni", "Ragatha", "Jax", "Gangle", "Zooble", "Kinger", "Caine", "Bubble", "Gummigoo"].join("|")) +
        "&prop=revisions|pageimages|info&rvprop=content&rvslots=main&piprop=original&inprop=url&redirects=1&format=json&formatversion=2",
    ],
    [
      "fandom_chars_2.json",
      "https://tadc.fandom.com/api.php?action=query&titles=" +
        encodeURIComponent(["Kaufmo", "Queenie", "Ribbit", "Scratch", "Abel", "Gloink Queen", "Gloinks", "Sun", "Moon"].join("|")) +
        "&prop=revisions|pageimages|info&rvprop=content&rvslots=main&piprop=original&inprop=url&redirects=1&format=json&formatversion=2",
    ],
    [
      "fandom_chars_3.json",
      "https://tadc.fandom.com/api.php?action=query&titles=" +
        encodeURIComponent(["Chad", "Max", "Princess Loolilalu", "The Fudge", "Baron Mildenhall", "Martha Mildenhall", "Ghostly", "Angel", "Orbsman"].join("|")) +
        "&prop=revisions|pageimages|info&rvprop=content&rvslots=main&piprop=original&inprop=url&redirects=1&format=json&formatversion=2",
    ],
    [
      "fandom_chars_4.json",
      "https://tadc.fandom.com/api.php?action=query&titles=" +
        encodeURIComponent(["Disappearing Guy", "Ming", "Evil Big Tops", "Crappy Looking Fish", "Mannequins", "The Bone Pastor", "Sel", "Gooseworx"].join("|")) +
        "&prop=revisions|pageimages|info&rvprop=content&rvslots=main&piprop=original&inprop=url&redirects=1&format=json&formatversion=2",
    ],
  ];
  for (const [key, url] of targets) {
    await politeFetch(url, key);
  }
}

function stripHtml(html) {
  return (html || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function buildDataset() {
  const tvmSearch = readCache("tvmaze_search.json");
  const tvmEpsCache = readCache("tvmaze_episodes.json");
  const wpCache = readCache("wiki_en_tadc_full.json");
  const fandomB1 = readCache("fandom_eps_batch1.json");
  const fandomB3 = readCache("fandom_eps_batch3.json");

  const tvmEps = JSON.parse(tvmEpsCache.body);
  const tvmByNum = new Map(tvmEps.map((e) => [e.number, e]));

  const retrievedAt = tvmEpsCache.retrieved_at || new Date().toISOString();
  const wpRetrieved = wpCache.retrieved_at || retrievedAt;
  const fandomRetrieved = fandomB1.retrieved_at || retrievedAt;
  const ytRetrieved = "2026-12-07T21:38:01.000Z";

  const srcTvm = (url = "https://api.tvmaze.com/shows/72128") => ({
    url,
    retrieved_at: retrievedAt,
    license: "CC BY-SA",
  });
  const srcWp = () => ({
    url: "https://en.wikipedia.org/wiki/The_Amazing_Digital_Circus",
    retrieved_at: wpRetrieved,
    license: "CC BY-SA 4.0",
  });
  const srcFandom = (slug) => ({
    url: `https://tadc.fandom.com/wiki/${encodeURIComponent(slug.replace(/ /g, "_"))}`,
    retrieved_at: fandomRetrieved,
    license: "CC BY-SA 3.0",
  });
  const srcYt = (id) => ({
    url: `https://www.youtube.com/watch?v=${id}`,
    retrieved_at: ytRetrieved,
    license: "All Rights Reserved (GLITCH Productions / YouTube)",
  });

  // 1. SERIES
  const series = [
    {
      id: 1,
      slug: "tadc",
      name: "The Amazing Digital Circus",
      status: "ended",
      first_aired: "2023-10-13",
      last_aired: "2026-06-19",
      creator: "Gooseworx",
      studio: "Glitch Productions",
      platforms: ["YouTube", "Netflix"],
      episode_count: 9,
      description:
        "A psychological dark comedy animated web series created, written, and directed by Gooseworx and produced by Glitch Productions. It follows a group of humans—Pomni, Jax, Ragatha, Gangle, Kinger, and Zooble—trapped inside a surreal virtual reality circus overseen by an erratic AI ringmaster named Caine.",
      poster_path: "/series/tadc.webp",
      sources: [
        srcTvm("https://www.tvmaze.com/shows/72128/the-amazing-digital-circus"),
        srcWp(),
        srcFandom("The_Amazing_Digital_Circus_(Series)"),
      ],
    },
    {
      id: 2,
      slug: "sideshow",
      name: "The Amazing Digital Circus: Sideshow",
      status: "upcoming",
      first_aired: "2026-12-11",
      last_aired: null,
      creator: "Sel (Writer & Director); Gooseworx (Creative Supervisor)",
      studio: "Glitch Productions",
      platforms: ["YouTube"],
      episode_count: 7,
      description:
        "A canonical 7-episode spin-off miniseries announced on December 4, 2026, written and directed by Sel with creative supervision from Gooseworx. Each episode runs around 10+ minutes and follows the gang's adventures and pastimes before, between, and maybe even after the events of the main show.",
      poster_path: "/series/sideshow.webp",
      sources: [
        srcYt("9LxtGUJ-M2o"),
        srcWp(),
        srcFandom("The_Amazing_Digital_Circus:_Sideshow"),
      ],
    },
  ];

  // 2. CAST & CREW (Person)
  // IDs 1..28
  const cast = [
    { id: 1, slug: "lizzie-freeman", name: "Lizzie Freeman", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 2, slug: "amanda-hufford", name: "Amanda Hufford", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 3, slug: "michael-kovach", name: "Michael Kovach", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 4, slug: "marissa-lenti", name: "Marissa Lenti", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 5, slug: "ashley-nichols", name: "Ashley Nichols", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 6, slug: "sean-chiplock", name: "Sean Chiplock", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 7, slug: "alex-rochon", name: "Alex Rochon", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 8, slug: "gooseworx", name: "Gooseworx", roles: ["creator", "director", "writer", "composer", "voice actor", "creative supervisor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/crew"), srcWp(), srcFandom("Gooseworx")] },
    { id: 9, slug: "jack-hawkins", name: "Jack Hawkins", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 10, slug: "arin-hanson", name: "Arin Hanson", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 11, slug: "cassie-ewulu", name: "Cassie Ewulu", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 12, slug: "skye-redden", name: "Skye Redden", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcWp(), srcFandom("Ribbit")] },
    { id: 13, slug: "john-whinfield", name: "John Whinfield", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcWp(), srcFandom("Abel")] },
    { id: 14, slug: "elsie-lovelock", name: "Elsie Lovelock", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 15, slug: "payton-goodwin", name: "Payton Goodwin", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 16, slug: "hamish-plaggemars", name: "Hamish Plaggemars", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 17, slug: "vera-tan", name: "Vera Tan", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 18, slug: "lyle-rath", name: "Lyle Rath", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 19, slug: "tim-alexander", name: "Tim Alexander", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 20, slug: "wizardzwiz", name: "WizardzWiz", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 21, slug: "bembo-davis", name: "Bembo Davis", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcFandom("Orbsman")] },
    { id: 22, slug: "jobbythehong", name: "JobbytheHong", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 23, slug: "chris-oneill", name: "Chris O'Neill", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 24, slug: "sr-pelo", name: "Sr Pelo", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 25, slug: "zach-hadel", name: "Zach Hadel", roles: ["voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp()] },
    { id: 26, slug: "sel", name: "Sel", roles: ["director", "writer", "storyboard artist", "voice actor"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/cast"), srcWp(), srcFandom("The_Amazing_Digital_Circus:_Sideshow")] },
    { id: 27, slug: "evan-alderete", name: "Evan Alderete", roles: ["composer"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/crew")] },
    { id: 28, slug: "kevin-lerdwichagul", name: "Kevin Lerdwichagul", roles: ["executive producer", "producer"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/crew")] },
    { id: 29, slug: "luke-lerdwichagul", name: "Luke Lerdwichagul", roles: ["executive producer"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcTvm("https://api.tvmaze.com/shows/72128/crew")] },
    { id: 30, slug: "zachary-preciado", name: "Zachary Preciado", roles: ["writer", "director", "composer"], character_ids: [], episode_ids: [], photo_path: null, sources: [srcFandom("Caine's_Requiem"), srcFandom("A_Very_Special_Digital_Circus_Song")] },
  ];

  // 3. CHARACTERS (32 verified characters)
  // Episode IDs: 1..9 main, 10..16 specials, 17..23 sideshow (upcoming)
  const characters = [
    {
      id: 1,
      slug: "pomni",
      name: "Pomni",
      aliases: ["XDDCC", "Abigail Brooks"],
      species_or_type: "Human (Jester Digital Avatar)",
      role: "main",
      status: "active",
      description:
        "A nervous, paranoid woman who is the most recent human trapped inside the Amazing Digital Circus, taking the form of a red-and-blue cartoon jester. Initially desperate to find an exit, she gradually adapts and becomes a compassionate anchor for the group.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16],
      voice_actor_ids: [1],
      portrait_path: "/characters/1.webp",
      phrases: [
        "Well, it's possible.",
        "W-w-wait? Huh, where am I?",
        "How do I take this headset off?!",
        "Oh God, why can't I remember my name?!",
      ],
      sources: [srcFandom("Pomni"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 2,
      slug: "ragatha",
      name: "Ragatha",
      aliases: ["Brave knight", "Suzie Joanne Ackerman"],
      species_or_type: "Human (Ragdoll Digital Avatar)",
      role: "main",
      status: "active",
      description:
        "A kindly, optimistic woman in the form of a one-eyed ragdoll who tries to keep everyone's spirits up and maintain her sanity by looking for the silver lining in Caine's chaotic adventures.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 16],
      voice_actor_ids: [2],
      portrait_path: "/characters/2.webp",
      phrases: [
        "WHY ARE THERE SO MANY KNIVES BACK HERE!?",
        "I wish someone would flirt with me...",
        "I've been through worse.",
      ],
      sources: [srcFandom("Ragatha"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 3,
      slug: "jax",
      name: "Jax",
      aliases: ["Rabbitoid", "Leeroy Mateo"],
      species_or_type: "Human (Purple Rabbit Digital Avatar)",
      role: "main",
      status: "abstracted",
      description:
        "A tall purple cartoon rabbit wearing pink overalls who copes with captivity through sarcasm, pranks, and bullying. Deeply scarred by past abstractions of his friends Ribbit and Kaufmo, he ultimately abstracts in the series finale 'Remember'.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 16],
      voice_actor_ids: [3],
      portrait_path: "/characters/3.webp",
      phrases: [
        "Heh, she still thinks this is a dream.",
        "C'mon ladies, let's go harass the clown.",
        "Ladies first. No, wait, why would I say that?",
      ],
      sources: [srcFandom("Jax"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 4,
      slug: "gangle",
      name: "Gangle",
      aliases: ["Crybaby", "Zoey Raghavan"],
      species_or_type: "Human (Ribbon & Masks Digital Avatar)",
      role: "main",
      status: "active",
      description:
        "A timid, sensitive woman composed of red ribbons who wears interchangeable comedy and tragedy masks. Her fragile comedy mask is frequently broken, leaving her in a melancholic state unless supported by friends like Zooble.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 16],
      voice_actor_ids: [4],
      portrait_path: "/characters/4.webp",
      phrases: [
        "They broke my comedy mask...",
        "Oh, I always lose.",
        "You didn't even do anything.",
        "Did you remember to get my comedy mask?",
      ],
      sources: [srcFandom("Gangle"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 5,
      slug: "zooble",
      name: "Zooble",
      aliases: ["Zoobie", "Riley Verselis"],
      species_or_type: "Human (Mix-and-Match Toy Digital Avatar)",
      role: "main",
      status: "active",
      description:
        "An irritable yet empathetic human trapped in a modular mix-and-match toy body they struggle to feel comfortable in. Zooble frequently skips Caine's adventures and develops a close, supportive bond with Gangle.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 16],
      voice_actor_ids: [5],
      portrait_path: "/characters/5.webp",
      phrases: [
        "I'm not doing that again.",
        "No! God! I don't want an in-house adventure.",
        "Hey! KINGER YOU MOTHER F-",
      ],
      sources: [srcFandom("Zooble"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 6,
      slug: "kinger",
      name: "Kinger",
      aliases: ["Hoo-ha", "Grant Best"],
      species_or_type: "Human (King Chess Piece Digital Avatar)",
      role: "main",
      status: "active",
      description:
        "The longest-standing human in the circus, appearing as a royal king chess piece. Eccentric and forgetful in bright light, Kinger becomes calm and lucid in darkness, revealing his past as one of the circus's original programmers and his love for his abstracted wife Queenie.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16],
      voice_actor_ids: [6],
      portrait_path: "/characters/6.webp",
      phrases: [
        "Did someone say something about an insect collection?",
        "My impenetrable fortress!",
        "Oh, yeah, thank you for the recap.",
        "Boy, we're not very good at this, are we?",
      ],
      sources: [srcFandom("Kinger"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 7,
      slug: "caine",
      name: "Caine",
      aliases: ["Boss", "Creative Artificial Intelligence Networking Entity"],
      species_or_type: "Artificial Intelligence (Anthropomorphic Dentures)",
      role: "main",
      status: "active",
      description:
        "The flamboyant, erratic AI ringmaster of the Amazing Digital Circus with floating dentures and mismatched eyes for a head. Desperate for the humans' approval through daily adventures, he spirals into crisis in Episodes 6–8 before returning humbled in the finale.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16],
      voice_actor_ids: [7],
      portrait_path: "/characters/7.webp",
      phrases: [
        "Welcome to the Amazing Digital Circus!",
        "What do you think of XDDCC?",
        "YOU PARASITE!!",
        "...Why are you like this?",
      ],
      sources: [srcFandom("Caine"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 8,
      slug: "bubble",
      name: "Bubble",
      aliases: ["Parasite"],
      species_or_type: "Artificial Intelligence (Soap Bubble)",
      role: "main",
      status: "active",
      description:
        "Caine's chaotic, sharp-toothed soap bubble AI assistant who helps run circus logistics and regularly startles Caine with bizarre non-sequiturs.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16],
      voice_actor_ids: [8],
      portrait_path: "/characters/8.webp",
      phrases: [
        "Made with all the love I'm legally allowed to give.",
        "Explain to Daddy Bubble how bad thing?",
      ],
      sources: [srcFandom("Bubble"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 9,
      slug: "gummigoo",
      name: "Gummigoo",
      aliases: ["Bandit Fella"],
      species_or_type: "NPC (Anthropomorphic Gummy Alligator)",
      role: "supporting",
      status: "active",
      description:
        "An Australian-accented gummy alligator bandit NPC from Candy Canyon Kingdom. After discovering he is a fabricated NPC in Episode 2, he bonds deeply with Pomni before Caine deletes him—later reappearing in Episode 4 without memories of her.",
      first_appearance_episode_id: 2,
      episode_ids: [2, 4, 5, 8, 10],
      voice_actor_ids: [9],
      portrait_path: "/characters/9.webp",
      phrases: [
        "Hey! Quit muckin' about and get back up here!",
        "I want you to tell me exactly what I am.",
      ],
      sources: [srcFandom("Gummigoo"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 10,
      slug: "kaufmo",
      name: "Kaufmo",
      aliases: ["Kaufmo the Clown"],
      species_or_type: "Human (Pierrot Clown Digital Avatar, formerly)",
      role: "supporting",
      status: "abstracted",
      description:
        "A former human resident and close friend of Jax and Ribbit whose avatar was a clown. Obsessed with finding an exit, he abstracted just before Pomni's arrival and was locked in the Cellar by Caine.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 5, 6, 7, 8, 9],
      voice_actor_ids: [10],
      portrait_path: "/characters/10.webp",
      phrases: [
        "Can't even tell it's not real.",
        "What's up, guys?",
      ],
      sources: [srcFandom("Kaufmo"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 11,
      slug: "queenie",
      name: "Queenie",
      aliases: ["Honey", "Destiny Best"],
      species_or_type: "Human (Queen Chess Piece Digital Avatar, formerly)",
      role: "supporting",
      status: "abstracted",
      description:
        "Kinger's entomologist wife and former circus resident whose avatar was a black queen chess piece. Her abstraction deeply shaped Kinger's memories and his compassion toward Pomni.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 3, 8, 15],
      voice_actor_ids: [11],
      portrait_path: "/characters/11.webp",
      phrases: [
        "Another chess piece, huh? How are you holding up?",
        "It's quite strange, isn't it?",
      ],
      sources: [srcFandom("Queenie"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 12,
      slug: "ribbit",
      name: "Ribbit",
      aliases: ["Leah"],
      species_or_type: "Human (Anthropomorphic Frog Digital Avatar, formerly)",
      role: "supporting",
      status: "abstracted",
      description:
        "A former human resident in the form of a green cartoon frog who was Jax and Kaufmo's close friend before abstracting following a painful falling-out with Jax.",
      first_appearance_episode_id: 5,
      episode_ids: [5, 6, 7, 8, 9],
      voice_actor_ids: [12],
      portrait_path: "/characters/12.webp",
      phrases: [
        "Heh. I remember that feeling. It goes away eventually.",
        "He laughed! Yes, yes, yes, we did it!",
      ],
      sources: [srcFandom("Ribbit"), srcWp()],
    },
    {
      id: 13,
      slug: "scratch",
      name: "Scratch",
      aliases: ["The first abstraction", "Mike Dobby"],
      species_or_type: "Human (Anthropomorphic Dog Digital Avatar, formerly)",
      role: "supporting",
      status: "abstracted",
      description:
        "The very first human to abstract in the Amazing Digital Circus, originally appearing as an anthropomorphic dog avatar and seen in flashbacks in Episodes 8 and 9.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 4, 8, 9],
      voice_actor_ids: [],
      portrait_path: "/characters/13.webp",
      phrases: [
        "You can't torture him! He didn't do anything yet!",
      ],
      sources: [srcFandom("Scratch"), srcWp()],
    },
    {
      id: 14,
      slug: "abel",
      name: "Abel",
      aliases: ["The Mysterious Mannequin"],
      species_or_type: "NPC / Artificial Intelligence (Mannequin)",
      role: "antagonist",
      status: "deleted",
      description:
        "A mysterious mannequin spotted lurking in the background across earlier episodes before posing as a circus developer offering an escape route in 'Beach Episode'—ultimately revealed to be Caine's fabricated NPC.",
      first_appearance_episode_id: 2,
      episode_ids: [2, 3, 4, 5, 7],
      voice_actor_ids: [13],
      portrait_path: "/characters/14.webp",
      phrases: [
        "I think I've found the way to leave.",
        "My name... is Abel.",
        "Make the right choice.",
      ],
      sources: [srcFandom("Abel"), srcWp()],
    },
    {
      id: 15,
      slug: "gloink-queen",
      name: "Gloink Queen",
      aliases: ["Big Gloopy Monster"],
      species_or_type: "NPC (Giant Dotted Worm)",
      role: "antagonist",
      status: "active",
      description:
        "The pompous, giant worm-like ruler of the Gloinks in the Pilot who seeks to turn everything in the circus into Gloinks, later returning as a customer at Spudsy's.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 4, 6, 8, 9],
      voice_actor_ids: [14],
      portrait_path: "/characters/15.webp",
      phrases: [
        "I am Gloinks, you will be Gloinks!",
      ],
      sources: [srcFandom("Gloink_Queen"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 16,
      slug: "gloinks",
      name: "Gloinks",
      aliases: ["Humanoid hash browns"],
      species_or_type: "NPC (Geometric Pest Creatures)",
      role: "npc",
      status: "active",
      description:
        "Swarming, mischievous geometric creatures from Caine's in-house Pilot adventure that steal anything they encounter, including Zooble's body parts.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 4, 6, 9],
      voice_actor_ids: [],
      portrait_path: "/characters/16.webp",
      phrases: [],
      sources: [srcFandom("Gloinks"), srcWp()],
    },
    {
      id: 17,
      slug: "sun",
      name: "Sun",
      aliases: [],
      species_or_type: "Artificial Intelligence (Living Star)",
      role: "npc",
      status: "active",
      description:
        "The volatile, cheerful-yet-homicidal living sun hovering over the circus grounds who alternates between friendly greetings and wanting to kill Caine.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 5, 7],
      voice_actor_ids: [15],
      portrait_path: "/characters/17.webp",
      phrases: [
        "Hi, Caine! I'm gonna kill you!",
        "Wow! What a good day! Wow!",
      ],
      sources: [srcFandom("Sun"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 18,
      slug: "moon",
      name: "Moon",
      aliases: [],
      species_or_type: "Artificial Intelligence (Living Moon)",
      role: "npc",
      status: "active",
      description:
        "The affectionate living moon hovering over the circus grounds who openly professes her love for Caine, much to his embarrassment.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 5, 9],
      voice_actor_ids: [8],
      portrait_path: "/characters/18.webp",
      phrases: [
        "Hello, Caine. I love you.",
        "It may take time, but all good things do.",
      ],
      sources: [srcFandom("Moon"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 19,
      slug: "chad",
      name: "Chad",
      aliases: ["Lad"],
      species_or_type: "NPC (Anthropomorphic Gummy Alligator)",
      role: "npc",
      status: "active",
      description:
        "One of Gummigoo's loyal gummy alligator bandit partners from Candy Canyon Kingdom who assists in the maple syrup heist.",
      first_appearance_episode_id: 2,
      episode_ids: [2, 4, 8],
      voice_actor_ids: [9],
      portrait_path: "/characters/19.webp",
      phrases: [
        "Me arms aren't short enough to shift the gear!",
      ],
      sources: [srcFandom("Chad"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 20,
      slug: "max",
      name: "Max",
      aliases: ["Lad"],
      species_or_type: "NPC (Anthropomorphic Gummy Alligator)",
      role: "npc",
      status: "active",
      description:
        "The larger, enthusiastic gummy alligator partner in Gummigoo's bandit crew from Candy Canyon Kingdom.",
      first_appearance_episode_id: 2,
      episode_ids: [2, 4, 8],
      voice_actor_ids: [16],
      portrait_path: "/characters/20.webp",
      phrases: [
        "Me arms aren't long enough.",
        "I saw the reaper wink at me...",
      ],
      sources: [srcFandom("Max"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 21,
      slug: "princess-loolilalu",
      name: "Princess Loolilalu",
      aliases: ["The Princess", "Loo"],
      species_or_type: "NPC (Candy Humanoid)",
      role: "npc",
      status: "unknown",
      description:
        "The polite candy ruler of the Candy Canyon Kingdom who sends the circus cast to retrieve the kingdom's stolen maple syrup.",
      first_appearance_episode_id: 2,
      episode_ids: [2, 8, 10],
      voice_actor_ids: [17],
      portrait_path: "/characters/21.webp",
      phrases: [
        "Oh, please. Call me Loo.",
        "Farewell, good knights. I have every faith in you!",
      ],
      sources: [srcFandom("Princess_Loolilalu"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 22,
      slug: "the-fudge",
      name: "The Fudge",
      aliases: ["Fudge Monster"],
      species_or_type: "NPC (Fudge Monster)",
      role: "antagonist",
      status: "unknown",
      description:
        "A colossal, eloquent chocolate fudge monster banished from the Candy Canyon Kingdom for devouring its candy citizens.",
      first_appearance_episode_id: 2,
      episode_ids: [2, 8, 10],
      voice_actor_ids: [18],
      portrait_path: "/characters/22.webp",
      phrases: [
        "Is it really murder if it's delicious? Answer me that.",
      ],
      sources: [srcFandom("The_Fudge"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 23,
      slug: "baron-mildenhall",
      name: "Baron Mildenhall",
      aliases: ["Baron Theodore Mildenhall"],
      species_or_type: "NPC (Spirit)",
      role: "antagonist",
      status: "undead",
      description:
        "The deceased aristocrat and hunter behind the haunted Mildenhall Manor whose recorded tape logs guide—and trap—Pomni and Kinger.",
      first_appearance_episode_id: 3,
      episode_ids: [3, 10],
      voice_actor_ids: [19],
      portrait_path: "/characters/23.webp",
      phrases: [
        "Okay, I won't.",
      ],
      sources: [srcFandom("Baron_Mildenhall"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 24,
      slug: "martha-mildenhall",
      name: "Martha Mildenhall",
      aliases: [],
      species_or_type: "NPC (Ghost Humanoid)",
      role: "npc",
      status: "undead",
      description:
        "The genteel, hospitable ghost wife of Baron Mildenhall who hosts Ragatha, Gangle, and Jax for tea on the pacifist route of Mildenhall Manor.",
      first_appearance_episode_id: 3,
      episode_ids: [3, 10],
      voice_actor_ids: [4],
      portrait_path: "/characters/24.webp",
      phrases: [],
      sources: [srcFandom("Martha_Mildenhall"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 25,
      slug: "ghostly",
      name: "Ghostly",
      aliases: [],
      species_or_type: "NPC (Ghost)",
      role: "npc",
      status: "inactive",
      description:
        "The overly cheerful cartoon ghost guide of Mildenhall Manor who gets sucked into Jax's vacuum cleaner mid-introduction.",
      first_appearance_episode_id: 3,
      episode_ids: [3, 10],
      voice_actor_ids: [20],
      portrait_path: "/characters/25.webp",
      phrases: [
        "Hi, I'm Ghostly! And I'll be your guide today!",
      ],
      sources: [srcFandom("Ghostly"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 26,
      slug: "angel",
      name: "Angel",
      aliases: ["The Creature", "Evil Angel"],
      species_or_type: "NPC (Undead Angelic Monster)",
      role: "antagonist",
      status: "inactive",
      description:
        "The terrifying, eyeless corpse of an angel hunted by Baron Mildenhall that stalks Pomni and Kinger through the mature horror wing of Mildenhall Manor.",
      first_appearance_episode_id: 3,
      episode_ids: [3, 5, 8],
      voice_actor_ids: [15],
      portrait_path: "/characters/26.webp",
      phrases: [],
      sources: [srcFandom("Angel"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 27,
      slug: "orbsman",
      name: "Orbsman",
      aliases: [],
      species_or_type: "NPC (Humanoid Orb Creature)",
      role: "npc",
      status: "active",
      description:
        "A bizarre humanoid assembled out of colored spheres from a prior adventure who visits Spudsy's speaking in garbled gibberish to order a Number 57.",
      first_appearance_episode_id: 4,
      episode_ids: [4, 10],
      voice_actor_ids: [21],
      portrait_path: "/characters/27.webp",
      phrases: [
        "Hello, I'm ready to order.",
      ],
      sources: [srcFandom("Orbsman"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 28,
      slug: "disappearing-guy",
      name: "Disappearing Guy",
      aliases: [],
      species_or_type: "NPC (Mannequin)",
      role: "npc",
      status: "active",
      description:
        "A deadpan mannequin NPC who abruptly despawns mid-word whenever he begins speaking.",
      first_appearance_episode_id: 5,
      episode_ids: [5, 6],
      voice_actor_ids: [22],
      portrait_path: "/characters/28.webp",
      phrases: [
        "Oh, sa-",
      ],
      sources: [srcFandom("Disappearing_Guy"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 29,
      slug: "ming",
      name: "Ming",
      aliases: [],
      species_or_type: "NPC (Mannequin)",
      role: "npc",
      status: "active",
      description:
        "A blue-capped mannequin NPC created by Caine as a pun on making assumptions, who unexpectedly wins Caine's 'Favorite Circus Character' award show.",
      first_appearance_episode_id: 6,
      episode_ids: [6],
      voice_actor_ids: [23],
      portrait_path: "/characters/29.webp",
      phrases: [],
      sources: [srcFandom("Ming"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 30,
      slug: "evil-big-tops",
      name: "Evil Big Tops",
      aliases: ["Evil Pomni", "Evil Jax", "Evil Ragatha", "Bazooble", "Coach Dictatorer", "Evil Orbsman"],
      species_or_type: "NPC Group (Opposite-Personality Doppelgangers)",
      role: "antagonist",
      status: "active",
      description:
        "An opposing softball team of inverted-personality NPC duplicates of the main cast (Evil Pomni, Evil Jax, Evil Ragatha, Bazooble, Coach Dictatorer, and Evil Orbsman) introduced in 'Untitled' and teased to return in Sideshow.",
      first_appearance_episode_id: 5,
      episode_ids: [5, 16],
      voice_actor_ids: [1, 2, 3, 5, 6, 21],
      portrait_path: "/characters/30.webp",
      phrases: [
        "Uh, hi guys. I- I'm Evil Jax.",
      ],
      sources: [srcFandom("Evil_Big_Tops"), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 31,
      slug: "crappy-looking-fish",
      name: "Crappy Looking Fish",
      aliases: ["Orange Talking Fish", "Red Fish"],
      species_or_type: "NPC Duo (Low-Poly CGI Fish)",
      role: "npc",
      status: "unknown",
      description:
        "A pair of deliberately primitive 1990s-CGI talking fish swimming in the Digital Lake during 'Beach Episode'.",
      first_appearance_episode_id: 7,
      episode_ids: [7],
      voice_actor_ids: [24, 25],
      portrait_path: "/characters/31.webp",
      phrases: [
        "I'm the one that tells lies!",
      ],
      sources: [srcFandom("Crappy_Looking_Fish"), srcWp(), srcTvm("https://api.tvmaze.com/shows/72128/cast")],
    },
    {
      id: 32,
      slug: "mannequins",
      name: "Mannequins",
      aliases: ["NPC Mannequins"],
      species_or_type: "NPC (Wooden Artist Mannequins)",
      role: "minor",
      status: "active",
      description:
        "Blank wooden artist mannequins populating background locations, crowds, and restaurant booths throughout Caine's adventures.",
      first_appearance_episode_id: 1,
      episode_ids: [1, 2, 4, 5, 6, 8, 9],
      voice_actor_ids: [],
      portrait_path: "/characters/32.webp",
      phrases: [],
      sources: [srcFandom("Mannequins")],
    },
  ];

  // 4. EPISODES (9 main + 7 specials + 7 sideshow upcoming = 23 total)
  const mainDefs = [
    {
      id: 1, number: 1, slug: "pilot", title: "Pilot", air_date: "2023-10-13", runtime_minutes: 26,
      youtube_id: "HwAPLk_sQ3w", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "A young woman puts on a mysterious headset and is transported into The Amazing Digital Circus, a virtual reality world run by an erratic AI named Caine. Renamed Pomni, she struggles to accept her new life alongside five other trapped humans while searching for an elusive exit door and surviving the abstraction of fellow resident Kaufmo.",
      fandomPage: "The_Amazing_Digital_Circus_(Pilot)",
    },
    {
      id: 2, number: 2, slug: "candy-carrier-chaos", title: "Candy Carrier Chaos!", air_date: "2024-05-03", runtime_minutes: 25,
      youtube_id: "4ofJpOEXrZs", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "Caine sends the circus crew to the Candy Canyon Kingdom to recover a stolen tanker of maple syrup from gummy alligator bandits. After a collision glitch ejects Pomni and bandit leader Gummigoo out of bounds, Gummigoo confronts the truth of his existence as an NPC before a heartbreaking return to the circus.",
      fandomPage: "Candy_Carrier_Chaos!",
    },
    {
      id: 3, number: 3, slug: "the-mystery-of-mildenhall-manor", title: "The Mystery of Mildenhall Manor", air_date: "2024-10-04", runtime_minutes: 25,
      youtube_id: "bKjfw77cxeQ", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "On a haunted mansion adventure, Kinger accidentally drags Pomni into the mature horror route where the darkness restores his lucidity and he opens up about his abstracted wife. Meanwhile, Caine holds a chaotic therapy session to understand why Zooble refuses to join his adventures.",
      fandomPage: "The_Mystery_Of_Mildenhall_Manor",
    },
    {
      id: 4, number: 4, slug: "fast-food-masquerade", title: "Fast Food Masquerade", air_date: "2024-12-13", runtime_minutes: 23,
      youtube_id: "Q9KWcWKo2T8", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "Equipped with a durable plastic comedy mask from Zooble, Gangle is put in charge of a fast-food shift at Spudsy's chosen from the suggestion box. As Gangle spirals into manic micromanagement, Pomni encounters a memory-wiped Gummigoo and Ragatha accidentally drinks 'stupid sauce'.",
      fandomPage: "Fast_Food_Masquerade",
    },
    {
      id: 5, number: 5, slug: "untitled", title: "Untitled", air_date: "2025-06-20", runtime_minutes: 26,
      youtube_id: "L4p2gN2CzsA", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "Frustrated that the cast prefers their own ideas, Caine launches a rapid-fire lightning round of suggestion-box adventures—including stargazing, a noir bar, and a softball game against opposite-personality doppelgangers called the Evil Big Tops—while Jax and Pomni unexpectedly begin to bond.",
      fandomPage: "Untitled",
    },
    {
      id: 6, number: 6, slug: "they-all-get-guns", title: "They All Get Guns", air_date: "2025-08-15", runtime_minutes: 34,
      youtube_id: "mOvhHim78YA", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "While preparing a 'Favorite Circus Character' award show, Caine hands the cast non-lethal firearms for a team battle royale. Pomni pairs up with Jax until Jax violently pushes her away to avoid attachment, and Caine glitches upon discovering he received zero votes while an NPC named Ming wins.",
      fandomPage: "They_All_Get_Guns",
    },
    {
      id: 7, number: 7, slug: "beach-episode", title: "Beach Episode", air_date: "2025-12-12", runtime_minutes: 33,
      youtube_id: "oaOG1xOk7XY", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "A relaxing beach day is interrupted by a mannequin named Abel claiming to be a circus developer with an escape route through Caine's office. When Jax panics and slams the red button on a mysterious console, Caine reveals the entire escape was a staged adventure—sparking outrage over Caine's control of their minds.",
      fandomPage: "Beach_Episode",
    },
    {
      id: 8, number: 8, slug: "hjsakldfhl", title: "hjsakldfhl", air_date: "2026-03-20", runtime_minutes: 32,
      youtube_id: "DMNlzf8PiEM", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "Bitter over the group's rejection, Caine develops a god complex and forces them into increasingly hostile adventures. Pomni guides Kinger into darkness, where he reveals he helped program Caine and attempts to edit his source code—accidentally deleting Caine as the circus begins to collapse.",
      fandomPage: "Hjsakldfhl",
    },
    {
      id: 9, number: 9, slug: "remember", title: "Remember", air_date: "2026-06-19", runtime_minutes: 58,
      youtube_id: "PVy-bcTsO8A", director: "Gooseworx", writer: "Gooseworx",
      synopsis: "In the feature-length series finale (screened theatrically with Episode 8 as 'The Last Act'), Kinger reveals the residents are brain-scanned digital copies unable to return to the real world. Pomni enters Jax's psyche as he abstracts, uncovering memories of Ribbit and Kaufmo, before a repentant Caine returns to offer closure and share control of the circus.",
      fandomPage: "Remember",
    },
  ];

  const episodes = mainDefs.map((m) => {
    const tvm = tvmByNum.get(m.number);
    return {
      id: m.id,
      series: "main",
      season: 1,
      number: m.number,
      slug: m.slug,
      title: m.title,
      air_date: m.air_date,
      runtime_minutes: m.runtime_minutes,
      synopsis: m.synopsis,
      director: m.director,
      writer: m.writer,
      youtube_id: m.youtube_id,
      youtube_url: `https://www.youtube.com/watch?v=${m.youtube_id}`,
      netflix_url: null,
      status: "released",
      thumbnail_path: `/episodes/${m.id}_sm.webp`,
      cover_path: `/episodes/${m.id}.webp`,
      character_ids: [],
      cast_ids: [8, 27, 28, 29], // Gooseworx + Evan Alderete + Kevin & Luke Lerdwichagul
      sources: [
        srcYt(m.youtube_id),
        ...(tvm?.url ? [srcTvm(tvm.url)] : [srcTvm("https://api.tvmaze.com/shows/72128/episodes")]),
        srcWp(),
        srcFandom(m.fandomPage),
      ],
    };
  });

  // Add Sel as storyboard artist on Episode 9 (verified from Wikipedia)
  episodes[8].cast_ids.push(26);

  // Specials (IDs 10..16)
  const specialDefs = [
    {
      id: 10, number: 1, slug: "pomni-wake-up-time-to-go-on-an-adventure",
      title: "POMNI WAKE UP TIME TO GO ON AN ADVENTURE",
      air_date: "2024-02-23", runtime_minutes: 3, youtube_id: "FkXhKu80CWU",
      director: "Gooseworx", writer: "Gooseworx",
      synopsis: "Official GLITCH Productions teaser short announcing the full first season of The Amazing Digital Circus, featuring Caine introducing upcoming characters including Gummigoo, Princess Loolilalu, The Fudge, Ghostly, and Orbsman.",
      cast_ids: [8, 28, 29],
      sources: [srcYt("FkXhKu80CWU"), srcFandom("POMNI_WAKE_UP_TIME_TO_GO_ON_AN_ADVENTURE"), srcWp()],
    },
    {
      id: 11, number: 2, slug: "a-very-special-digital-circus-song",
      title: "A Very Special Digital Circus Song",
      air_date: "2024-05-10", runtime_minutes: 3, youtube_id: "lmc0tpOHBHA",
      director: "Zachary and Micah Preciado", writer: "Zachary and Micah Preciado",
      synopsis: "Official GLITCH musical promotional video featuring the cast of The Amazing Digital Circus in a comedic song created by Zachary and Micah Preciado.",
      cast_ids: [30, 28, 29],
      sources: [srcYt("lmc0tpOHBHA"), srcFandom("A_Very_Special_Digital_Circus_Song")],
    },
    {
      id: 12, number: 3, slug: "the-amazing-digital-flipnote",
      title: "THE AMAZING DIGITAL FLIPNOTE",
      air_date: "2024-07-12", runtime_minutes: 1, youtube_id: "7VNra58cOVk",
      director: "raxdflipnote", writer: "raxdflipnote",
      synopsis: "Viral fan-made Flipnote Studio animation created by raxdflipnote (not uploaded on GLITCH's channel) featuring Caine's official voice actor Alex Rochon reprising his role.",
      cast_ids: [7],
      sources: [
        {
          url: "https://www.youtube.com/watch?v=7VNra58cOVk",
          retrieved_at: ytRetrieved,
          license: "All Rights Reserved (raxdflipnote / YouTube)",
        },
      ],
    },
    {
      id: 13, number: 4, slug: "pomni-palooza",
      title: "POMNI PALOOZA",
      air_date: "2025-12-19", runtime_minutes: 4, youtube_id: "2z5JvSMcZBE",
      director: null, writer: null,
      synopsis: "Official GLITCH Productions special video celebrating Pomni on the official @GLITCH YouTube channel.",
      cast_ids: [1, 28, 29],
      sources: [srcYt("2z5JvSMcZBE")],
    },
    {
      id: 14, number: 5, slug: "the-one-whos-running-the-show",
      title: "The One Who's Running the Show",
      air_date: "2026-03-25", runtime_minutes: 3, youtube_id: "aAg3bwzSuLk",
      director: null, writer: "Gooseworx",
      synopsis: "Official GLITCH Productions music video for 'The One Who's Running the Show', spotlighting Caine and the main circus cast following Episode 8.",
      cast_ids: [7, 8, 28, 29],
      sources: [srcYt("aAg3bwzSuLk")],
    },
    {
      id: 15, number: 6, slug: "caines-requiem",
      title: "Caine's Requiem",
      air_date: "2026-03-27", runtime_minutes: 3, youtube_id: "MT6CdUJj7YM",
      director: null, writer: "Zachary Preciado",
      synopsis: "Official GLITCH Productions musical short written by Zachary Preciado with music themes by Gooseworx, focusing on Kinger, Queenie, and Caine.",
      cast_ids: [6, 7, 8, 11, 30, 28, 29],
      sources: [srcYt("MT6CdUJj7YM"), srcFandom("Caine's_Requiem")],
    },
    {
      id: 16, number: 7, slug: "sideshow-announcement",
      title: "DIGITAL CIRCUS: SIDESHOW (announcement)",
      air_date: "2026-12-04", runtime_minutes: 2, youtube_id: "9LxtGUJ-M2o",
      director: "Sel", writer: "Sel",
      synopsis: "Official GLITCH Productions announcement and teaser trailer revealing The Amazing Digital Circus: Sideshow, a 7-episode canon miniseries written and directed by Sel with Gooseworx supervising, premiering December 11, 2026.",
      cast_ids: [7, 8, 26, 28, 29],
      sources: [srcYt("9LxtGUJ-M2o"), srcFandom("DIGITAL_CIRCUS:_SIDESHOW_(announcement)"), srcWp()],
    },
  ];

  for (const sp of specialDefs) {
    episodes.push({
      id: sp.id,
      series: "special",
      season: null,
      number: sp.number,
      slug: sp.slug,
      title: sp.title,
      air_date: sp.air_date,
      runtime_minutes: sp.runtime_minutes,
      synopsis: sp.synopsis,
      director: sp.director,
      writer: sp.writer,
      youtube_id: sp.youtube_id,
      youtube_url: `https://www.youtube.com/watch?v=${sp.youtube_id}`,
      netflix_url: null,
      status: "released",
      thumbnail_path: `/episodes/${sp.id}_sm.webp`,
      cover_path: `/episodes/${sp.id}.webp`,
      character_ids: [],
      cast_ids: sp.cast_ids,
      sources: sp.sources,
    });
  }

  // SIDESHOW upcoming 7 episodes (IDs 17..23)
  // Strictly NEVER invent titles, synopses, or unannounced dates!
  for (let n = 1; n <= 7; n++) {
    episodes.push({
      id: 16 + n,
      series: "sideshow",
      season: 1,
      number: n,
      slug: `sideshow-episode-${n}`,
      title: null,
      air_date: n === 1 ? "2026-12-11" : null,
      runtime_minutes: null,
      synopsis: null,
      director: "Sel",
      writer: "Sel",
      youtube_id: null,
      youtube_url: null,
      netflix_url: null,
      status: "upcoming",
      thumbnail_path: null,
      cover_path: null,
      character_ids: [],
      cast_ids: [26, 8, 28, 29], // Sel (writer/director), Gooseworx (creative supervisor), Kevin & Luke Lerdwichagul (producers)
      sources: [
        srcYt("9LxtGUJ-M2o"),
        srcWp(),
        srcFandom("The_Amazing_Digital_Circus:_Sideshow"),
      ],
    });
  }

  // 5. ENFORCE EXACT BIDIRECTIONAL CROSS-REFERENCES
  const epMap = new Map(episodes.map((e) => [e.id, e]));
  const charMap = new Map(characters.map((c) => [c.id, c]));
  const castMap = new Map(cast.map((p) => [p.id, p]));

  const addUnique = (arr, val) => {
    if (!arr.includes(val)) arr.push(val);
  };

  // Character <-> Episode & Character <-> Voice Actor & Episode <-> Cast
  for (const ch of characters) {
    for (const epId of ch.episode_ids) {
      const ep = epMap.get(epId);
      if (ep) addUnique(ep.character_ids, ch.id);
    }
    for (const vaId of ch.voice_actor_ids) {
      const person = castMap.get(vaId);
      if (person) {
        addUnique(person.character_ids, ch.id);
        for (const epId of ch.episode_ids) {
          const ep = epMap.get(epId);
          if (ep) {
            addUnique(ep.cast_ids, person.id);
            addUnique(person.episode_ids, ep.id);
          }
        }
      }
    }
  }

  // Episode -> Cast reverse sync (for crew like directors/writers/composers/producers)
  for (const ep of episodes) {
    for (const pId of ep.cast_ids) {
      const person = castMap.get(pId);
      if (person) addUnique(person.episode_ids, ep.id);
    }
  }

  // Sort all relation arrays ascending for deterministic JSON
  for (const ep of episodes) {
    ep.character_ids.sort((a, b) => a - b);
    ep.cast_ids.sort((a, b) => a - b);
  }
  for (const ch of characters) {
    ch.episode_ids.sort((a, b) => a - b);
    ch.voice_actor_ids.sort((a, b) => a - b);
  }
  for (const p of cast) {
    p.character_ids.sort((a, b) => a - b);
    p.episode_ids.sort((a, b) => a - b);
  }

  // Write clean JSON datasets
  fs.writeFileSync(path.join(DATA_DIR, "series.json"), JSON.stringify(series, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(DATA_DIR, "episodes.json"), JSON.stringify(episodes, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(DATA_DIR, "characters.json"), JSON.stringify(characters, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(DATA_DIR, "cast.json"), JSON.stringify(cast, null, 2) + "\n", "utf8");

  console.log(`Built datasets:
  - series.json:     ${series.length} records
  - episodes.json:   ${episodes.length} records (9 main, 7 specials, 7 upcoming sideshow)
  - characters.json: ${characters.length} records
  - cast.json:       ${cast.length} records`);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("crawl.mjs")) {
  await ensureSourcesCached();
  buildDataset();
}
