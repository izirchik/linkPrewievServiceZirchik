# Link Preview Service (linkPrewievServiceZirchik) - Project Instructions

## Project Overview

`linkPrewievServiceZirchik` is a Node.js web service built with Express (ES Modules) designed to generate rich link previews by fetching web pages, extracting metadata (title, description, image), and returning structured JSON. It also includes specialized handlers for YouTube (via YouTube Data API) and Kinopoisk, domain-specific parsing rules (`parsingRules.json`), blocked domains filtering (`blockedDomains.json`), single-flight in-memory caching, and a browser-side CyTube frontend integration module.

## Tech Stack & Environment

- **Runtime:** Node.js v22.22.2 (specified in `package.json` engines)
- **Language:** JavaScript (ES Modules, `type: "module"` in `package.json`)
- **Framework:** Express 4
- **HTTP Client:** Got (`got`)
- **Metadata Extraction:** Metascraper (`metascraper` and plugins for author, date, description, image, logo, publisher, title, url), Cheerio (`cheerio`)
- **Encoding & Character Detection:** `iconv-lite`, `chardet`
- **CORS:** Enabled via `cors` middleware

## Repository Structure

- `app.js` — Main entry point setting up Express app, middleware, and routes.
- `routes/` — HTTP routers (`api.js`, `web.js`).
- `middleware/` — Request middleware (`singleFlightCache.js` for caching and deduplication).
- `previewGeneratorEngine/` — Core metadata extraction engine:
  - `previewGenerator.js` — Orchestrates fetching, HTML parsing, metadata extraction, and poster fallback.
  - `sitesCrawler.js` — Handles HTTP fetching, streaming, and encoding detection.
  - `parseMetadata.js` — Integrates metascraper and Cheerio fallback parsers.
  - `getImage.js` — Validates and selects preview images/posters.
  - `parsingRulesManager.js` — Manages domain-specific rules (`parsingRules.json`).
- `utils/` — Utility modules:
  - `logger.js` — Centralized application logger.
  - `logFileWriter.js` — Saves large payload logs.
  - `debugHandler.js` — Legacy/supplementary debugging utilities.
  - `youtubePreviewHandler.js` & `fetchYoutubeMetadata.js` — YouTube API integration.
  - `kinopoiskPreviewHandler.js` — Kinopoisk API integration.
  - `helpers.js` — Common helper utilities.
- `parsingRules.json` — Domain-specific parsing rules and classifications.
- `blockedDomains.json` — Blocklist of domains.
- `public/javascripts/` — Browser scripts (including CyTube chat link preview module).
- `views/` — HTML test interface (`index.html`).
- `docs/` — Comprehensive project documentation (see [docs/index.md](docs/index.md)).

## Development Workflows & Scripts

Defined in `package.json`:
- `npm start` — Starts the production/default server (`node ./app.js`). Default port: `3002` (configurable via `PORT` environment variable).
- `npm run start_verbose` — Runs with verbose logging (`verbose.env`).
- `npm run start_debug` — Runs with debug configuration (`debug.env`).
- `npm run start_debug_whitelist` — Runs with whitelist debug configuration (`debugWhitelist.env`).

## Architecture & Conventions

1. **Modules & ES6 Imports:** All code uses ES Modules (`import`/`export`). Maintain strict adherence to Node.js v22 best practices.
2. **Error Handling:** Asynchronous operations must handle failures gracefully, ensuring requests do not hang. Use structured logging via `utils/logger.js`.
3. **Caching & Single-Flight:** Rapid duplicate requests for the same URL are deduplicated and cached in-memory using `singleFlightCache.js`.
4. **Security & Credentials:** Never commit API keys (`YOUTUBE_API_KEY`, `KINOPOISK_API_KEY`) or sensitive `.env` files. Use environment variables.

## Documentation Index

Detailed guides are located in the `docs/` directory:
- [Documentation Index](docs/index.md)
- [Project Overview](docs/overview.md)
- [Architecture & Modules](docs/architecture.md)
- [Request Flow](docs/request-flow.md)
- [HTTP API Reference](docs/api.md)
- [Configuration Guide](docs/configuration.md)
- [Operations & Deployment](docs/operations.md)
- [CyTube Frontend Module](docs/cytube-frontend-module.md)
- [Security & Technical Audit](docs/audit.md)
- [Open Questions](docs/open-questions.md)
