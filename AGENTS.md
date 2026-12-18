## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## This project

Avenira is a static Astro theme; case studies, insights and authors come from Strapi (`strapi/`).

- Content: `src/content.config.ts` defines the `cases`, `insights` and `authors` collections with a custom loader (`src/lib/strapi-loader.ts`). With `STRAPI_URL` set it fetches from Strapi; otherwise it reads `src/data/cms/*.json`. Queries live in `src/lib/cms-queries.mjs`, shared with `scripts/sync-cms.mjs`. List rules (featured, order, related) are in `src/lib/cms.ts`.
- Strapi schemas are in `strapi/src/api/*/content-types/*/schema.json`. When you change one, update the matching interface and zod schema in `src/content.config.ts` and the query in `src/lib/cms-queries.mjs`.
- Animations: `public/js/avenira.js` is the interaction runtime (GSAP based). Each page sets `data-ix-page` on `<html>` from `src/config/pages.json`, which selects the animations registered for that page; elements are targeted with `data-ix-target` JSON and `data-ix-component-id`. Keep these attributes and the class names in section markup unchanged, or hovers and reveals stop working. `src/components/ui/Button.astro` builds the primary button with its hover targets; pass a unique `instance` per button.
- Styles: `src/styles/` (normalize, base, avenira, ix-initial), imported in this order in `BaseLayout.astro`. Fonts come from the Astro Fonts API and are referenced through `--font-*` variables.
- Secrets: never commit `.env` files or tokens. All configuration is read from environment variables (see `.env.example` and `strapi/.env.example`).
- Before finishing a change: `npm run build`, `npm run check` and `npm run check:fingerprints`.
