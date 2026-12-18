# Avenira Strapi

Strapi 5 backend for the Avenira Astro theme: **Case Study**, **Insight** and **Author** collections, sample content, and the Strapi MCP server.

## Setup

```sh
cp .env.example .env    # replace every "tobemodified" value with your own secrets
npm install
npm run dev             # http://localhost:1337/admin — create the first admin user
```

Generate a secret with `node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"`.

## Sample content

```sh
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=your-password npm run seed
```

You can also keep the credentials in `.admin-credentials.local.json` (`{ "email": "...", "password": "..." }`), which git ignores.

The seed script:

1. signs in as the admin and creates a short-lived admin token, limited to creating, reading, updating and publishing the three collections;
2. uploads the images in `data/seed/images/` to the Media Library (the MCP server cannot upload files);
3. creates the authors, then creates and publishes the case studies and insights through the **MCP server** (`create_author`, `create_case`, `publish_case`, `create_insight`, `publish_insight`);
4. deletes the token.

It does nothing when case studies already exist. Pass `--force` to run it anyway (`npm run seed -- --force`).

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST`, `PORT` | `0.0.0.0`, `1337` | Server address |
| `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY` | — | Secrets: set your own |
| `MCP_ENABLED` | `true` | Serve the MCP server at `POST /mcp` |
| `PUBLIC_READ` | `true` | Let the Public role read the three collections (`find`, `findOne`). Set `false` and give the site a read-only API token to keep the API private. |

## MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled in `config/server.ts`. Create an **Admin token** (Settings > Admin tokens) with the permissions the assistant should have, then connect it, for example in Claude Code:

```sh
claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer <ADMIN_TOKEN>"
```

The assistant can then list, read, create, update, publish and unpublish case studies, insights and authors, and browse the Media Library. Content-type schemas are edited in code (`src/api/*/content-types/`), not through MCP.

## Content model

- **Author**: name, slug, role, photo; related to the insights and case studies they wrote or led.
- **Case Study** (draft and publish): title, slug, practice, short title, client, duration, engagement length, practices involved, lead partner → Author, summary, main image, metrics (3 × value/label), results (4 × value/label), story (rich text, Markdown), featured on Home, order.
- **Insight** (draft and publish): title, slug, practice, excerpt, read time, publish date, main image, author → Author, body (rich text, Markdown), featured.
