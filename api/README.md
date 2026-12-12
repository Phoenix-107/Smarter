# Smarter API

NestJS + TypeScript REST API for Bango Bie, backed by PostgreSQL through Prisma. All routes live under `/api`.

## Stack

- **Framework:** NestJS (`src/modules/*`), Node 22.5+
- **Database:** PostgreSQL, Prisma 6 (`prisma/schema.prisma`)
- **Auth:** JWT (`@nestjs/jwt`, `JwtAuthGuard`), `scrypt` password hashing, registration/login input validated in `profile.validation.ts`
- **LLM:** OpenAI-compatible chat completions (`AiClientService`), configured for Gemini; optional delegation to `../ai-service`
- **Reminders:** `GET /api/notifications/schedule` computes reminders honoring quiet hours and categories

## Structure

```text
api/
├── prisma/            schema.prisma, seed.ts, migrations/
└── src/
    ├── common/        http-exception.filter.ts, password.ts
    ├── modules/
    │   ├── ai-client/   LLM API + optional FastAPI client
    │   ├── assistant/   guardrails, knowledge retrieval, chat sessions
    │   ├── auth/        JwtModule, JwtAuthGuard, @CurrentUser
    │   ├── exercise/    recommendations, activity logs
    │   ├── health/      GET /health (DB and optional AI service)
    │   ├── nutrition/   food catalog, meal logs, macro/fiber feedback
    │   ├── profile/     register/login, wellness profile, notification settings
    │   ├── routine/     routine windows, compatible activities
    │   └── wellness/    vitals, sleep, mood, 7-day habit summary
    ├── prisma/          PrismaService, seed-data.ts
    ├── app.module.ts
    └── main.ts
```

## Setup

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push          # local development only, see "Database"
npm run prisma:seed
npm run build && npm start  # http://localhost:3000/api/health
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (hosted databases usually need `?sslmode=require`) |
| `JWT_SECRET` | Production | 16+ random characters (`openssl rand -hex 32`). A dev secret is generated if unset outside production |
| `JWT_EXPIRES_IN` | No | Days only, e.g. `7d` (default `7d`) |
| `PORT` | No | Default `3000` |
| `NODE_ENV` | No | `production` enforces `JWT_SECRET` |
| `BANGO_BIE_AUTO_SEED` | No | Seeds the catalog and demo user on boot unless `false`. Set `false` in production once seeded |
| `LLM_API_KEY` | For chat | Gemini key from Google AI Studio. Server-side only |
| `LLM_API_URL` | For chat | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` |
| `LLM_MODEL` | For chat | Exact model ID from AI Studio |
| `AI_SERVICE_URL` | No | FastAPI service URL. Empty runs the API standalone |
| `AI_SERVICE_TIMEOUT_MS` | No | Default `8000` (chat waits at least 15000) |

Set all three `LLM_*` values explicitly. If they are unset the code falls back to OpenAI's URL and model name.

## Scripts

| Script | Purpose |
|---|---|
| `npm run build` / `npm start` | Compile to `dist/` and run it |
| `npm run dev` | Watch mode through `tsx` (see Troubleshooting before using) |
| `npm run lint` | Type-check (`tsc --noEmit`) |
| `npm test` | Unit, rule and module tests (`tsx --test`) |
| `npm run prisma:generate` / `prisma:push` / `prisma:migrate` / `prisma:seed` | Prisma client, schema push, migrations, seed |

## Database

- **Local:** `npx prisma db push` is fine.
- **Production:** use migrations. If the database was created with `db push`, baseline it once:

```bash
mkdir -p prisma/migrations/0_init
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql
printf 'provider = "postgresql"\n' > prisma/migrations/migration_lock.toml
DATABASE_URL="<production url>" npx prisma migrate resolve --applied 0_init
```

After that, `npx prisma migrate deploy` is safe at startup. Commit `prisma/migrations/`.

## Conventions

- Every route needs `Authorization: Bearer <jwt>` except `GET /health`, `POST /auth/register`, `POST /auth/login` and `POST /auth/demo`.
- Errors return `{ "error": string, "errors"?: string[], "statusCode": number }`.
- Request bodies are validated by hand-written functions in each module's `*.validation.ts`.

## Endpoints

- **Health:** `GET /health`
- **Auth & profile:** `POST /auth/register`, `POST /auth/login`, `POST /auth/demo`, `GET /profile`, `PUT /profile/wellness`, `PATCH /profile/notifications`, `GET /notifications/schedule`
- **Routine & activities:** `GET /routine`, `PUT /routine`, `GET /activities`
- **Exercise:** `GET /recommendations`, `POST /recommendations/refresh`, `POST /recommendations/:id/action`, `GET /activity-logs`, `POST /activity-logs`
- **Nutrition:** `GET /foods`, `GET /meals`, `POST /meals`, `DELETE /meals/:id`
- **Wellness:** `GET /wellness/history`, `GET /wellness/summary`, `POST /wellness/vitals`, `POST /wellness/sleep`, `POST /wellness/mood`
- **Assistant:** `GET /knowledge-sources`, `GET /assistant/sessions`, `GET /assistant/sessions/:id/messages`, `POST /assistant/chat`

## Assistant flow

`POST /assistant/chat` runs: input safety check (medication and dosage questions are declined) → keyword retrieval over seeded knowledge sources → prompt with the user's profile, 7-day summary and recent chat history → LLM → reply with citations. Chat needs `LLM_API_KEY`.

## Deploy to Fly.io

`Dockerfile` (in `api/`):

```dockerfile
FROM node:22-slim
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
COPY . .
RUN npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
```

`.dockerignore`: `node_modules`, `dist`, `.env`. In `fly.toml`: `primary_region = "fra"`, `internal_port = 3000`, `auto_stop_machines = "off"`, `min_machines_running = 1`.

```bash
cd api                      # fly.toml must be in the current directory
fly launch --no-deploy
fly secrets set DATABASE_URL="..." JWT_SECRET="$(openssl rand -hex 32)" \
  LLM_API_KEY="..." LLM_API_URL="https://generativelanguage.googleapis.com/v1beta/openai/chat/completions" \
  LLM_MODEL="..." BANGO_BIE_AUTO_SEED=false
fly deploy --ha=false
curl https://<app>.fly.dev/api/health
```

Use a database region close to the Fly region. If the database was created with `db push`, baseline it (see Database) before using `migrate deploy`.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Cannot read properties of undefined (reading 'register')` | `npm run dev` runs under `tsx`, which does not emit decorator metadata, so Nest injects nothing. Use `npm run build && npm start`, or switch `dev` to `nest start --watch` (`npm i -D @nestjs/cli`) |
| Fly: `Error: P3005` / app exits at start | Database has tables but no migration history. Baseline it (see Database) |
| Fly: app not listening on `0.0.0.0:3000` | The process crashed before listening. Check `fly logs` |
| Fly: `the config ... is missing an app name` | Run `fly` commands from `api/`, or pass `-a <app> -c api/fly.toml` |
| Fly: `Region ... is deprecated` | Change `primary_region` in `fly.toml` (for example `fra`) and redeploy |
| Chat returns an error | `LLM_*` unset or wrong, or the Gemini free-tier quota is exhausted |
