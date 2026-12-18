# Avenira Astro Theme

Avenira is a consulting and coaching theme for business advisers, coaches and small consultancies, built with [Astro](https://astro.build). Case studies and articles are managed in [Strapi](https://strapi.io).

- 12 pages: Home, About, Services, Pricing, Contact, Case Studies, Insights, Style Guide, Licenses, Instructions, Changelog and 404
- A page for every case study (`/cases/<slug>`) and article (`/insights/<slug>`), generated from Strapi
- A preloader, a hero background video, a cookie banner, accordions, a pricing toggle, and scroll, scrub and parallax animations (GSAP)
- Contact, newsletter and subscribe forms that post to any form endpoint
- Self-hosted Google Fonts (Astro Fonts API), SEO and Open Graph tags, a sitemap
- Static output: deploy anywhere (Vercel config included)

## Quick start

Requires Node.js 22.23.4 or later.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/
```

The site builds without a running Strapi: it reads the content snapshot in `src/data/cms/`, with its images in `public/cms/`.

## Environment variables

Copy `.env.example` to `.env`. Every value is optional; `.env` is never committed.

| Variable | Purpose |
| --- | --- |
| `SITE_URL` | Public URL of the site, used for canonical links, Open Graph and the sitemap. On Vercel the production domain is used when it is empty. |
| `STRAPI_URL` | Strapi server to build from. Leave it empty to build from the snapshot. |
| `STRAPI_API_TOKEN` | Read-only Strapi API token. Only needed when Strapi's Public role cannot read the collections. |
| `PUBLIC_FORM_ENDPOINT` | URL that receives the forms as a POST (Formspree, Basin, your own API...). Leave it empty for demo mode: the forms show their success message without sending anything. |

## Content with Strapi

The `strapi/` folder is a Strapi 5 project with three collections:

| Collection | Fields | Used on |
| --- | --- | --- |
| **Case Study** (`case`) | title, slug, practice, short title, client, duration, engagement length, practices involved, lead partner (Author), summary, main image, 3 metrics, 4 results, story (rich text), featured on Home, order | Home "Selected cases", Case Studies, `/cases/<slug>` |
| **Insight** (`insight`) | title, slug, practice, excerpt, read time, publish date, main image, author (Author), body (rich text), featured | Home "Insights", Insights, `/insights/<slug>` |
| **Author** (`author`) | name, slug, role, photo, and the case studies and insights they wrote | Bylines, lead partner |

Lists follow the same rules as the original design:

- Home "Selected cases" shows up to 4 case studies marked *Featured on Home*, in *Order*. The first case study in *Order* is the featured case on the Case Studies page.
- The three newest *Featured* insights fill the Home insights block and the Insights page top list. The newest one is the *Editor's pick*.
- "More case studies" and "Related reading" show three other items, never the page you are on.

### Run Strapi locally

```sh
cd strapi
cp .env.example .env        # then replace every "tobemodified" secret
npm install
npm run dev                 # admin at http://localhost:1337/admin, create your admin user
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npm run seed
```

`npm run seed` uploads the sample images and creates the authors, case studies and insights through the **Strapi MCP server** (see below). It skips seeding when case studies already exist; pass `--force` to seed anyway.

Then build the site from Strapi:

```sh
# in the theme root, with STRAPI_URL=http://localhost:1337 in .env
npm run build
```

### Deploying with Strapi

Astro builds a static site, so Strapi content is read at build time:

1. Host Strapi (Strapi Cloud, a VPS, Render, Railway...) and set the same collections there (deploy the `strapi/` folder).
2. Set `STRAPI_URL` (and `STRAPI_API_TOKEN` if the API is private) in your host's environment variables.
3. Trigger a new build after publishing content, for example with a Strapi webhook that calls your host's deploy hook.

If you deploy without a Strapi server, run `npm run cms:sync` first. It downloads the published content and images into `src/data/cms/` and `public/cms/`, and the site builds from that snapshot. A failing Strapi request fails the production build rather than publishing an empty site.

### Strapi MCP server

The Strapi project enables the official [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) (Strapi 5.47+), so an AI assistant can read and edit content. It is on by default (`MCP_ENABLED=true` in `strapi/.env`) and listens at `POST /mcp`, authenticated with an **Admin token** (Settings > Admin tokens).

To connect Claude Code:

```sh
claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer <ADMIN_TOKEN>"
```

Tools are generated from the admin token's permissions: `list_case`, `get_case`, `create_case`, `update_case`, `publish_case`, the same for `insight` and `author`, and media library tools. The MCP server cannot change content-type schemas or upload files: schemas live in `strapi/src/api/`, and images are uploaded in the Media Library (or by `npm run seed`).

## Customising

- **Site settings**: name, navigation, header button, footer links, contact details, social links, cookie banner and preloader text are in `src/config/site.json`.
- **Colours, type and spacing**: CSS custom properties at the top of `src/styles/avenira.css`.
- **Fonts**: `fonts` in `astro.config.mjs`. Keep the CSS variable names or rename them in the stylesheet.
- **Pages**: `src/pages/`. Page sections are components in `src/components/sections/<page>/`.
- **Images**: `public/images/`. The hero video is in `public/videos/`.
- **Animations**: add `data-reveal="fade-up"`, `"stagger"`, `"scale"` or `"scrub"` to an element, `data-parallax` to an image wrapper, and `data-hero` to hero items.

## Project structure

```text
public/
  cms/            images of the content snapshot
  images/         theme images
  js/             animation runtime and vendored jQuery / GSAP
  videos/         hero video
scripts/
  sync-cms.mjs               npm run cms:sync
  check-fingerprints.mjs     npm run check:fingerprints
src/
  components/     layout, sections (one folder per page), cms cards, ui, seo
  config/         site.json (settings), pages.json (animation scope per page)
  content.config.ts   Strapi collections (Astro content layer)
  data/cms/       content snapshot
  layouts/        BaseLayout.astro
  lib/            Strapi client and loader, content queries, helpers
  pages/          routes
  scripts/        form handling
  styles/         CSS
strapi/           Strapi 5 project (schemas, seed data, MCP enabled)
```

## Credits

Photos from [Lummi](https://www.lummi.ai/licence), video from [Pexels](https://www.pexels.com/license/), fonts under the [SIL Open Font License](https://openfontlicense.org). See the Licenses page.
