# Juke

A full-stack music streaming app built at Fullstack Academy. React + Redux frontend, Express/PostgreSQL backend.

## Prerequisites

- **Node.js** v24 LTS (see [Node 24 compatibility notes](#node-24-compatibility) below)
- **pnpm** 11 (`packageManager` in `package.json`)
- **PostgreSQL** 14+ running locally

### PostgreSQL setup (local dev)

Install PostgreSQL (e.g. `winget install PostgreSQL.PostgreSQL.17` on Windows, `brew install postgresql` on macOS). Create a password-authenticated role with no superuser privileges. It owns the `juke` database:

```bash
psql -U postgres -c "CREATE ROLE juke WITH LOGIN PASSWORD 'juke' NOSUPERUSER;"
pnpm run db-init
```

`pnpm run db-init` connects to `postgres://localhost:5432/postgres` and creates the `juke` database when it is missing. If the `juke` role already exists, the script makes that role the owner. Set `PGUSER` / `PGPASSWORD` when that maintenance connection asks for a password.

Development reads `DATABASE_URL` when it is set, and otherwise uses `postgres://localhost:5432/juke`. Point it at the role above:

```bash
DATABASE_URL=postgres://juke:juke@localhost:5432/juke
```

When `NODE_ENV` is `production`, the server reads `POSTGRESQL_URI` instead.

## Setup

```bash
pnpm install          # install dependencies
pnpm run db-init      # create the juke PostgreSQL database (one-time)
export DATABASE_URL=postgres://juke:juke@localhost:5432/juke
pnpm run seed         # seed DB from the bundled music.xml library
pnpm start            # Vite (:3000) + tsx-watched API (:1337)
```

The API listens on `127.0.0.1` and port `1337`. Set `HOST` to bind a different address (`HOST=0.0.0.0` accepts connections from other machines) and `PORT` to change the port.

## Commands

| Command | Description |
|---------|-------------|
| `pnpm start` | Vite dev server (:3000) + tsx-watched API (:1337) |
| `pnpm run db-init` | Create the juke PostgreSQL database (one-time setup) |
| `pnpm run seed` | Seed database from the bundled `music.xml` library |
| `pnpm run seed -- --force` | Re-seed, dropping existing data |
| `pnpm run seed -- --unlimited` | Import all tracks from `music.xml` (default cap: 500 tracks) |
| `pnpm test` | Server-side tests (Vitest) |
| `pnpm run typecheck` | Type-check the browser and server TypeScript projects |
| `pnpm run build` | Production build (Vite → `public/`) |

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `HOST` | `127.0.0.1` | Address the API binds to |
| `PORT` | `1337` | API port |
| `DATABASE_URL` | `postgres://localhost:5432/juke` | Development Postgres URL |
| `POSTGRESQL_URI` | | Postgres URL when `NODE_ENV=production` |

## Node 24 compatibility

The codebase is written in TypeScript, bundled with Vite, and tested with Vitest, on modern dependencies (`pg@8`, `@reduxjs/toolkit`, `react-router-dom@7`) that run on Node 24 LTS without patches or workarounds. The server runs directly from TypeScript via `tsx`.
