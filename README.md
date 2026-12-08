# TADC Archive — Astro + Tailwind CSS v4.3

Sitio web y **API abierta** sobre *The Amazing Digital Circus* y su spin-off *SIDESHOW*: episodios, personajes, reparto y equipo, con relaciones cruzadas entre todos ellos.

> Proyecto fan no oficial, sin fines de lucro. No está afiliado a Glitch Productions ni a Gooseworx.

## Stack

- **Astro 7** (salida estática, layouts y componentes reutilizables, rutas dinámicas `[slug]`)
- **Tailwind CSS v4.3** vía `@tailwindcss/vite` — tokens en `@theme`, sin `tailwind.config.js`
- Datos en JSON (`data/`), validados con **Zod**; imágenes locales en WebP, usadas tal cual vienen de la wiki (sin recortes ni filtros)
- Diseño **Glitch arcade**: azul noche, rojo y amarillo de la serie, tipografías Bricolage Grotesque, Space Grotesk y Silkscreen (autoalojadas con Fontsource)

## Requisitos

- Node.js 22 o superior

## Instalación y uso

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # genera /dist (184 páginas HTML)
npm run preview    # sirve /dist
npm run test:api   # con preview corriendo: prueba endpoints y rutas
```

## Idiomas

El sitio está en **español** (por defecto) e **inglés**, con selector ES / EN en la cabecera. Cada idioma lleva su prefijo (`/es/…`, `/en/…`) y `/` redirige al idioma del navegador (o a `/es/`). Se usa el soporte `i18n` de Astro con las páginas en `src/pages/[lang]/` (una sola copia por vista) y los textos en `src/i18n/es.ts` y `src/i18n/en.ts`; `useI18n()` entrega el diccionario, los enlaces localizados y los formateadores de fechas, estados y roles. Los segmentos de ruta (`/episodios/`, `/personajes/`…) son iguales en ambos idiomas. Los textos de la serie (sinopsis, descripciones, frases, alias) están en inglés en los datos base y su traducción al español vive en data/i18n/es.json (validada con npm run validate); la API los expone en translations.es. Mientras cargan, las imágenes muestran un skeleton y la consola de la API un spinner. Las grillas son fluidas (auto-grid-*), así que se adaptan a cualquier ancho o zoom.

## Páginas

Todas las rutas llevan el prefijo `/es/` o `/en/`.

| Ruta | Descripción |
|---|---|
| `/` | Redirige al idioma · `/es/` y `/en/`: portada: destacados, estrenos recientes, cuenta regresiva de SIDESHOW |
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
├── data/                  # series, episodios, personajes y reparto (JSON); la caché del crawler (raw/) no se versiona
├── public/images/         # portadas, miniaturas y retratos WebP (con alfa)
├── scripts/               # crawl, images, validate, sync, test_api, check_links
└── src/
    ├── layouts/           # BaseLayout
    ├── components/        # 34 componentes reutilizables (ver abajo)
    ├── i18n/              # es.ts, en.ts (diccionarios) e index.ts (useI18n, rutas por idioma)
    ├── lib/               # data.ts (carga + relaciones), format.ts, media.ts, api.ts, site.ts
    ├── pages/             # [lang]/ (sitio en es y en) + endpoints /api/*.json.ts
    ├── scripts/filter.ts  # filtrado cliente sincronizado con la URL
    └── styles/global.css  # @import "tailwindcss" + @theme (único archivo CSS)
```

Componentes: **estructura** (`Header`, `Footer`, `PageHero`, `Breadcrumb`, `NavLink`, `LanguageSwitcher`), **marcos y media** (`Frame`, `Portrait`, `EpisodeImage`, `Avatar`), **tarjetas y listas** (`EpisodeCard`/`EpisodeList`, `CharacterCard`/`CharacterList`, `CastCard`/`CastList`), **secciones** (`RelatedSection`, `SectionHeading`, `Catalog`, `FilterBar`, `NeighborNav`, `EmptyState`, `Panel`, `Fact`), **tema arcade** (`GlitchTitle`, `Ticker`, `ArcadeFloor`, `Countdown`, `RoleBadge`, `JsonLink`) y **API** (`Terminal`, `EndpointRow`).

## Cumplimiento de la rúbrica

| Criterio | Cómo se cumple |
|---|---|
| Astro y estructura | Layout único, 34 componentes reutilizables, rutas estáticas y dinámicas `[slug]`; 184 páginas HTML (91 por idioma + 404 + redirección raíz) sin errores de build y 0 enlaces rotos (`node scripts/check_links.mjs`) |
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
| `npm run sync` | Actualiza SIDESHOW cuando salen episodios nuevos |

## Fuentes y licencias

Datos: [TVMaze](https://www.tvmaze.com/api) (CC BY-SA), [Wikipedia](https://en.wikipedia.org/wiki/The_Amazing_Digital_Circus) (CC BY-SA 4.0), [TADC Wiki](https://tadc.fandom.com/) (CC BY-SA 3.0) y el canal oficial de GLITCH. Personajes e imágenes © Glitch Productions / Gooseworx.
