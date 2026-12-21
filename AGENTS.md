# AGENTS.md

## Repository Snapshot
- Project: Recomte, a server-rendered caravan sales catalogue with a separate admin interface.
- Runtime: Node.js LTS (`.node-version`), ESM JavaScript, and pnpm.
- Servers: Fastify 5 public and admin servers, with EJS templates and SQLite through `better-sqlite3`.
- Front end: Vite for the `src/client/` entry point, Tailwind CSS 4 built separately, plus static assets and browser scripts under `public/`.
- Image processing: Sharp; admin uploads and image ordering are supported.
- Operations: Docker Compose, shell deployment and database-sync scripts, and GitHub Actions workflows.

## Application Shape
- `src/server/index.js` initializes the database and starts both servers by default. `SERVER_MODE` can select `all`, `public`, or `admin`; dedicated public and admin entry points are also available.
- The public server renders catalogue, caravan, home, contact, and privacy pages. It also serves legacy JSON routes, versioned catalogue API routes, sitemap and robots.txt, and the optional weather endpoint.
- The admin server serves authenticated management pages and legacy and versioned admin APIs. Keep public and admin concerns on their existing separate servers.
- Authentication uses sessions stored in SQLite, Argon2 password hashes, CSRF protection, and login throttling.
- Database schema access is in `db/`; numbered, versioned migrations are in `db/migrations/` and run at startup unless disabled.
- Runtime data is stored outside source files under `storage/` by default.

## Project Layout
- `src/server/`: public/admin entry points and shared Fastify setup.
- `src/modules/`: page, catalogue, admin, auth, sitemap, and weather domains.
- `src/middleware/` and `src/utils/`: shared middleware and helpers.
- `src/client/`: Vite-processed browser entry point.
- `public/`: static assets and browser JavaScript.
- `views/`: EJS templates.
- `db/`: SQLite setup and migrations.
- `scripts/`: development, database, and operational scripts.
- `tests/`: standalone Node.js test scripts.
- `docs/`: project and API documentation.
- `docker/`: Docker image and Compose configuration.

## Editing Code
- Keep server code under `src/server/`, domain code under `src/modules/`, shared helpers under `src/utils/`, and browser JavaScript under `public/js/` unless an existing module clearly belongs elsewhere.
- Keep ESM JavaScript; the TypeScript migration has not happened.
- Preserve the existing Fastify, EJS, and SQLite architecture and the separate server boundaries.
- Follow the existing ESLint rule allowing `_`-prefixed unused variables.
- Treat `ym` as a read-only browser global in `public/js/**/*.js`.
- Keep API route behavior and documentation aligned with `docs/api-v1.md`.

## Runtime and Storage
- `STORAGE_ROOT` defaults to the repository's `storage/` directory.
- `DB_PATH` defaults to `storage/db/app.db`; it overrides only the database file location.
- Backups are stored under `storage/backups/`; caravan images are stored under `storage/images/caravans/`.
- `MIGRATIONS_AUTO=0` (also `false`, `no`, or `off`) disables automatic migrations. `MIGRATIONS_VERBOSE` enables migration diagnostics.
- `SESSION_SECRET` and `NODE_ENV` are required by both servers. The admin server also requires `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
- `OPENWEATHER_API_KEY` is optional; it enables the homepage weather widget and `/api/weather` response.
- Keep environment references consistent with `README.md` and `.env.example`.

## Development and Build
- Use `corepack enable` and `pnpm install`.
- `pnpm dev` runs both Fastify servers and Vite with the development asset integration.
- `pnpm build` creates the Vite production bundle and manifest. Production server startup requires this build.
- `pnpm start` runs both Fastify servers; use `pnpm start:public` or `pnpm start:admin` for one server.
- Tailwind CSS has a separate build: `pnpm css:build`; use `pnpm css:watch` while editing styles.
- `pnpm lint` runs ESLint.
- Database commands: `pnpm db:init`, `pnpm db:seed`, `pnpm db:migrations`, and `pnpm db:backup`.
- `pnpm admin:passwd` resets an admin password.

## Testing
- There is no `pnpm test` script. Tests are standalone Node scripts; run the relevant `node tests/<name>.js` script.
- Migration changes: `tests/test-db-migrations.js`.
- Authentication or admin flow changes: `tests/test-auth-protection.js` and `tests/test-csrf-protection.js`.
- Input validation or rendered output changes: `tests/test-sql-injection.js` and `tests/test-xss-protection.js`.
- API changes: `tests/test-api-v1.js`; Vite asset changes: `tests/test-vite-assets.js`; weather changes: `tests/test-weather.js`.
- `tests/smoke-http.js` checks a running server; see `TEST_PATH` and `TEST_PORT` handling in the script.
- CI builds the frontend and runs lint and test workflows. Do not assume one wildcard command runs all standalone tests.

## Dependencies and Repository Workflow
- Renovate manages dependency updates and labels them `deps`; major updates use the dependency dashboard, and lockfile maintenance is scheduled for Mondays.
- Write a commit message when a task directly modifies code; documentation-only edits do not need one.
- Read `README.md` before changing application behavior or setup.
- Use Gitea MCP for repository metadata, issues, pull requests, branches, commits, tags, and releases. Use it for `dark_zoul/recomte` issue state and open issue lists; avoid Git commands when Gitea MCP can answer the repository question.
- Prefer available MCP tools when they can directly answer a question. Use the filesystem for repository files and the terminal for builds, tests, linters, servers, and artifact inspection.
