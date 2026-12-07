# TADC Archive — Astro + Tailwind CSS v4.3

Sitio web y **API abierta** sobre *The Amazing Digital Circus* y su spin-off *SIDESHOW*: episodios, personajes, reparto y equipo, con relaciones cruzadas entre todos ellos.

> Proyecto fan no oficial, sin fines de lucro. No está afiliado a Glitch Productions ni a Gooseworx.

## Stack

- **Astro 7** (salida estática, layouts y componentes reutilizables, rutas dinámicas `[slug]`)
- **Tailwind CSS v4.3** vía `@tailwindcss/vite` — tokens en `@theme`, sin `tailwind.config.js`
- Datos en JSON (`data/`), validados con **Zod**; imágenes WebP locales con fondo transparente (`npm run cutout`)
- Diseño **Glitch arcade**: azul noche, rojo y amarillo de la serie, tipografías Bricolage Grotesque, Space Grotesk y Silkscreen (autoalojadas con Fontsource)

## Requisitos

- Node.js 22 o superior

## Instalación y uso

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # genera /dist (92 páginas)
npm run preview    # sirve /dist
npm run test:api   # con preview corriendo: prueba endpoints y rutas
```

## Páginas

| Ruta | Descripción |
|---|---|
| `/` | Portada: destacados, estrenos recientes, cuenta regresiva de SIDESHOW |
| `/episodios/` | Catálogo con filtros por tipo, personaje y búsqueda |
| `/episodios/[slug]/` | Ficha del episodio: personajes, reparto, anterior/siguiente |
| `/personajes/` | Catálogo con filtros por rol, actor de voz y búsqueda |
| `/personajes/[slug]/` | Ficha: frases, apariciones, actor de voz |
| `/reparto/` | Actores de voz y equipo creativo, filtros por función y personaje |
| `/reparto/[slug]/` | Ficha: personajes interpretados y episodios |
| `/sideshow/` | Estado, estreno y episodios del spin-off |
| `/api/` | Documentación y consola «Probar» en vivo |

Los filtros se reflejan en la URL (`/personajes/?rol=main&actor=lizzie-freeman`), por lo que las vistas se pueden compartir y las fichas enlazan al catálogo ya filtrado (filtrado cruzado episodios ↔ personajes ↔ reparto). Los estados vacíos y los datos faltantes (episodios sin título, personajes sin retrato, SIDESHOW sin reparto) están cubiertos.

## API

JSON estático, de solo lectura, sin autenticación. Listas: `{ count, results }`.

| Endpoint | Descripción |
|---|---|
| `/api/index.json` | Índice de recursos y conteos |
| `/api/series.json`, `/api/series/{slug}.json` | Series (`tadc`, `sideshow`) |
| `/api/episodes.json`, `/api/episodes/{slug}.json` | Episodios; el detalle expande personajes y reparto |
| `/api/characters.json`, `/api/characters/{slug}.json` | Personajes; el detalle expande episodios y voces |
| `/api/cast.json`, `/api/cast/{slug}.json` | Reparto y equipo |
| `/api/sideshow.json` | Estado de SIDESHOW y sus 7 episodios |

```js
const pomni = await (await fetch("/api/characters/pomni.json")).json();
console.log(pomni.name, pomni.voice_actors[0].name);
```

## Estructura

```
├── astro.config.mjs
├── data/                  # series, episodios, personajes y reparto (JSON) + crudos en raw/
├── public/images/         # portadas, miniaturas y retratos WebP (con alfa)
├── scripts/               # crawl, images, cutout, validate, sync, test_api, check_links
└── src/
    ├── layouts/           # BaseLayout
    ├── components/        # 31 componentes reutilizables (ver abajo)
    ├── lib/               # data.ts (carga + relaciones), format.ts, media.ts, api.ts, site.ts
    ├── pages/             # sitio + endpoints /api/*.json.ts
    ├── scripts/filter.ts  # filtrado cliente sincronizado con la URL
    └── styles/global.css  # @import "tailwindcss" + @theme (único archivo CSS)
```

Componentes: **estructura** (`Header`, `Footer`, `PageHero`, `Breadcrumb`, `NavLink`), **marcos y media** (`Frame`, `Portrait`, `EpisodeImage`, `Avatar`), **tarjetas y listas** (`EpisodeCard`/`EpisodeList`, `CharacterCard`/`CharacterList`, `CastCard`/`CastList`), **secciones** (`RelatedSection`, `SectionHeading`, `Catalog`, `FilterBar`, `NeighborNav`, `EmptyState`, `Panel`, `Fact`), **tema arcade** (`GlitchTitle`, `Ticker`, `ArcadeFloor`, `Countdown`, `RoleBadge`, `JsonLink`) y **API** (`Terminal`, `EndpointRow`).

## Cumplimiento de la rúbrica

| Criterio | Cómo se cumple |
|---|---|
| Astro y estructura | Layout único, 31 componentes reutilizables, rutas estáticas y dinámicas `[slug]`; 92 páginas sin errores de build y 0 enlaces rotos (`node scripts/check_links.mjs`) |
| Dinamismo e interconexión | Episodios ↔ personajes ↔ reparto con listado, detalle y filtrado cruzado; estados vacíos, datos faltantes y errores de carga de la API cubiertos |
| Tailwind v4.3 | `@import "tailwindcss"` + `@theme` para colores, fuentes, sombras y animaciones; sin clases arbitrarias, sin CSS inline y un solo archivo CSS |
| Diseño visual y coherencia | Estética de arcade/CRT acorde a *The Amazing Digital Circus*; contraste de texto AA (≥ 4,5:1); animaciones con `prefers-reduced-motion` |
| Responsivo | Verificado sin desbordamiento horizontal a 360 px y 768 px; menú móvil funcional |
| Git y entrega | Commits semánticos progresivos, `.gitignore` limpio y este README |

## Scripts de datos

| Comando | Función |
|---|---|
| `npm run validate` | Valida esquemas Zod, ids duplicados y consistencia bidireccional episodio ↔ personaje ↔ reparto |
| `npm run crawl` | Regenera los JSON desde TVMaze, Wikipedia y TADC Wiki (≤ 1 req/s, respeta robots.txt) |
| `npm run images` | Descarga imágenes y las convierte a WebP, recortando el fondo blanco de los retratos |
| `npm run cutout` | Recorta el fondo de los retratos ya descargados (idempotente) |
| `npm run sync` | Actualiza SIDESHOW cuando salen episodios nuevos |

## Fuentes y licencias

Datos: [TVMaze](https://www.tvmaze.com/api) (CC BY-SA), [Wikipedia](https://en.wikipedia.org/wiki/The_Amazing_Digital_Circus) (CC BY-SA 4.0), [TADC Wiki](https://tadc.fandom.com/) (CC BY-SA 3.0) y el canal oficial de GLITCH. Personajes e imágenes © Glitch Productions / Gooseworx.
