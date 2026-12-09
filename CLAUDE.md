# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Turborepo monorepo (declared in [turbo.json](turbo.json), workspaces in [package.json](package.json)):

- [apps/api/](apps/api/) — NestJS 11 backend (TypeScript), Prisma + PostgreSQL, Socket.IO gateway, JWT auth, Swagger.
- [apps/web/](apps/web/) — Next.js 16 + React 19 frontend (App Router, TanStack Query, Tailwind v4, TipTap).
- [packages/shared/](packages/shared/) — Shared types/constants/utils, imported as `@ttmflow/shared` (workspace dep).

## Shared constants & governance matrix

[packages/shared/src/constants/governance-matrix.ts](packages/shared/src/constants/governance-matrix.ts) is the **single source of truth** (marked `⭐ SOURCE DE VÉRITÉ UNIQUE`) for which committee validates which milestone per model/track combination. The backend `ProjectsService.create()` calls `getProjectMilestones()` from this file to auto-generate milestones — never duplicate or inline this logic elsewhere.

The shared package also exports `MILESTONE_LABELS`, `MILESTONE_ORDER`, `TRACK_MILESTONES`, role constants, and status helpers. The frontend has local copies of some of these constants (e.g. in `apps/web/lib/constants.ts`) — prefer importing from `@ttmflow/shared` and avoid duplicating.

## Critical conventions

### Next.js 16, not the one in your training data

[apps/web/AGENTS.md](apps/web/AGENTS.md) (mirrored as [apps/web/CLAUDE.md](apps/web/CLAUDE.md)) is a hard rule: **before writing any web code, read the relevant guide in `node_modules/next/dist/docs/`**. APIs, conventions, and file structure differ from older Next.js. Heed deprecation notices.

### API response envelope

Every NestJS controller return value is wrapped by [apps/api/src/common/interceptors/transform.interceptor.ts](apps/api/src/common/interceptors/transform.interceptor.ts) into `{ success: true, data: <return value> }`. The frontend axios client in [apps/web/lib/api.ts](apps/web/lib/api.ts) unwraps via `r.data.data` — preserve that shape on both ends when adding endpoints.

Error responses from [apps/api/src/common/filters/http-exception.filter.ts](apps/api/src/common/filters/http-exception.filter.ts) have the shape `{ success: false, error: string, statusCode, timestamp, path }`. Validation errors from `ValidationPipe` carry `message` as an array of field-level strings.

### Global validation pipe

[apps/api/src/main.ts](apps/api/src/main.ts) registers `ValidationPipe` with `whitelist: true, forbidNonWhitelisted: true, transform: true`. Any property not declared on a DTO will be **rejected**, not silently dropped. New request fields require corresponding `class-validator` decorators on a DTO.

### Global API prefix

The API mounts everything under `/api` (`app.setGlobalPrefix('api')`), and Swagger lives at `/api/docs`. Frontend `NEXT_PUBLIC_API_URL` already includes the `/api` segment — don't double it.

### Static uploads

Files written to `apps/api/uploads/` are served at `/uploads/*` (see `useStaticAssets` in main.ts). The body limit is bumped to **50 MB** for both JSON and urlencoded — keep that in mind when adding upload-adjacent flows.

## Common commands

The **root** scripts use `pnpm --filter` and require pnpm. If pnpm is not installed, run commands directly inside the workspace package using `npm` — the per-app scripts are npm-compatible.

### Bring up infrastructure

```bash
docker compose up -d   # postgres (5432), redis (6379), minio (9000/9001)
```

Credentials and ports are baked into [docker-compose.yml](docker-compose.yml) and must match `apps/api/.env` (`DATABASE_URL`, `REDIS_URL`, `MINIO_*`).

### Database (Prisma)

From [apps/api/](apps/api/):

```bash
npx prisma migrate deploy   # apply existing migrations (production-style)
npx prisma migrate dev      # create+apply a new migration in dev
npx prisma db seed          # seed (runs apps/api/prisma/seed.ts via ts-node)
npx prisma studio           # GUI on :5555
npx prisma generate         # regenerate @prisma/client after schema edits
```

Root equivalents (need pnpm): `pnpm db:migrate`, `pnpm db:seed`, `pnpm db:studio`, `pnpm db:push`.

### Run dev servers

```bash
# from apps/api:  npm run start:dev   → http://localhost:3001/api  (Swagger at /api/docs)
# from apps/web:  npm run dev          → http://localhost:3000
# or from root (needs pnpm):  pnpm dev (turbo runs both in parallel)
```

### Tests (API only — web has no test setup)

From [apps/api/](apps/api/):

```bash
npm test                                  # all unit tests (*.spec.ts under src/)
npm test -- path/to/file.spec.ts          # single file
npm test -- -t "name of the test"         # filter by test name
npm run test:watch
npm run test:cov                          # coverage to apps/api/coverage/
npm run test:e2e                          # uses test/jest-e2e.json
```

### Lint / format

`npm run lint` (per app — `eslint --fix`). API also has `npm run format` (Prettier).

## Backend architecture

NestJS modular layout under [apps/api/src/](apps/api/src/). [app.module.ts](apps/api/src/app.module.ts) wires:

`AuthModule`, `ProjectsModule`, `VotesModule`, `AuditModule`, `NotificationsModule`, `DeliverablesModule`, `RisksModule`, `SessionsModule`, `AdminModule` — plus a global `PrismaModule` and `ConfigModule`.

- **Auth**: JWT (access + refresh) via Passport. The frontend interceptor in [apps/web/lib/api.ts](apps/web/lib/api.ts) auto-refreshes on 401 and redirects to `/auth/login` on failure — don't break that contract.
- **Sessions**: HTTP controller + a Socket.IO gateway ([sessions.gateway.ts](apps/api/src/sessions/sessions.gateway.ts)) for live committee meetings (chat, presence). The gateway uses the **`/sessions` namespace** (not root). Frontend connects via `socket.io-client` to `NEXT_PUBLIC_WS_URL`.
- **Audit**: User actions are recorded in `AuditLog`; the admin module exposes them. Audit writes are fire-and-forget side effects — there is no transactional guarantee if the main operation succeeds but audit fails.
- **Notifications**: `NotificationsService` only persists records to the DB — no emails are sent despite `@nestjs-modules/mailer` being installed. Outbound email is not implemented.
- **Roles**: `OWNER | COMMITTEE_MEMBER | ADMIN | OBSERVER` (Prisma enum). Admin endpoints are gated by role guards. Sidebar nav visibility is also filtered client-side, but that is UI-only — it does not replace server-side guards.
- **BullMQ**: The `bullmq` package is installed but not wired up. It is intended for future async job processing (e.g. notification dispatch). `analytics/` under `apps/api/src/` is an empty placeholder.

## Domain model (key Prisma relations)

Defined in [apps/api/prisma/schema.prisma](apps/api/prisma/schema.prisma). The TTM (Time-To-Market) workflow:

```
Project ──< Milestone (T-1, T0, T1, T2, T3, T3C, T4) ──< Vote
   │                            │
   ├──< Deliverable ──< Files / Versions / Comments
   ├──< Session ──< SessionParticipant / SessionChatMessage
   └──< Risk

Committee (MTTM/COMMERCIAL/TECHNIQUE/PROJET_CAB/OTTM) ──< CommitteeMember >── User
```

A `Project` advances through ordered `Milestone`s; each milestone is reviewed by a `Committee` whose members cast `Vote`s (`GO | NOGO | INPUTS`). The `quorumPercent` field on `Milestone` (added by migration `20260329223939_add_milestone_quorum_percent`) overrides the committee's default quorum on a per-milestone basis. `ProjectStatus` reflects where the project sits in that flow.

When changing the schema, the **enum and status names are referenced in shared types** ([packages/shared/src/types/](packages/shared/src/types/)) and across the frontend — propagate renames carefully.

## Frontend architecture

Next.js 16 App Router under [apps/web/app/](apps/web/app/) (`auth/`, `dashboard/...`). Reusable pieces in [apps/web/components/](apps/web/components/) (organized by domain: `committee`, `deliverables`, `projects`, `risks`, `sessions`, plus `layout/`, `common/`, `ui/`). Data layer is **TanStack Query hooks** in [apps/web/hooks/](apps/web/hooks/) (`useProjects`, `useSessions`, `useVoting`, …) calling typed helpers in [apps/web/lib/api.ts](apps/web/lib/api.ts).

JWT tokens live in `localStorage` (`accessToken` / `refreshToken`). The axios client reads directly from `localStorage` — treat it as the single source of truth for auth state. A Zustand `authStore` also holds the user object (with Zustand `persist`), but token reads always go through `localStorage`.

`useProject(id)` polls with a hardcoded `refetchInterval: 10000` (10 s) to pick up vote updates in near-real-time. All other TanStack Query hooks use the library default stale time.

## Environment

Single `.env` at [apps/api/.env](apps/api/.env) (no `.env` for web — public vars are inlined or come from the OS). Required vars: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `MINIO_*`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `API_PORT`, `WEB_PORT`.

## Windows / Git Bash quirks

- `taskkill /PID <pid> /F` fails in Git Bash because `/PID` is reinterpreted as a path. Use **`taskkill //PID <pid> //F`** (double slash) when killing dev servers.
- Find the PID holding a port with `netstat -ano | grep ":<port>"`.
