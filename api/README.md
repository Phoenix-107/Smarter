# Bango Bie API

NestJS + TypeScript REST API for the Bango Bie wellness application, backed by PostgreSQL via Prisma ORM.

## Tech Stack

- **Framework**: NestJS + TypeScript (`src/modules/*`)
- **Database**: PostgreSQL
- **ORM**: Prisma (`prisma/schema.prisma`, `src/prisma/seed-data.ts`, `prisma/seed.ts`)
- **Authentication**: JWT (`@nestjs/jwt` + `JwtAuthGuard`) with `node:crypto` `scrypt` password hashing
- **AI & LLM**: Provider-agnostic OpenAI-compatible External LLM API (`AiClientService`), with optional delegation to `../ai-service` (`AI_SERVICE_URL`)
- **Notifications**: User quiet-hours and category preferences + computed reminder schedule (`GET /api/notifications/schedule`) consumed by Expo Notifications on mobile

## Directory Structure

```text
api/
├── prisma/
│   ├── schema.prisma          # PostgreSQL data model
│   └── seed.ts                # CLI seed entrypoint
└── src/
    ├── common/
    │   ├── http-exception.filter.ts  # Normalizes error JSON to { error, errors?, statusCode }
    │   └── password.ts               # scrypt password hashing & timing-safe verification
    ├── modules/
    │   ├── ai-client/         # External LLM API + optional FastAPI client
    │   ├── assistant/         # Safety guardrails, knowledge retrieval, chat sessions/messages
    │   ├── auth/              # JwtModule, JwtAuthGuard, @CurrentUser decorator
    │   ├── exercise/          # Personalized recommendations & activity logging
    │   ├── health/            # GET /api/health (DB & optional AI service check)
    │   ├── nutrition/         # Food catalog, meal logging, macro & fiber feedback
    │   ├── profile/           # Auth routes, wellness profile, notification preferences/schedule
    │   ├── routine/           # Daily routine windows & compatible activity catalog
    │   └── wellness/          # Vitals, sleep, mood check-ins, and 7-day habit summary
    ├── prisma/
    │   ├── prisma.module.ts
    │   ├── prisma.service.ts
    │   └── seed-data.ts       # Idempotent catalog, knowledge source, and demo user seed
    ├── app.module.ts
    └── main.ts
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `JWT_SECRET` | Prod | Ephemeral dev secret | Signing secret (16+ chars required in production) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token lifetime |
| `PORT` | No | `3000` | HTTP port |
| `LLM_API_URL` | No | `https://api.openai.com/v1/chat/completions` | OpenAI-compatible Chat Completions endpoint |
| `LLM_API_KEY` | For chat | `""` | API key for external LLM (optional for localhost endpoints) |
| `LLM_MODEL` | No | `gpt-4o-mini` | Model identifier sent to the LLM endpoint |
| `AI_SERVICE_URL` | No | `""` | Optional FastAPI service URL (e.g. `http://localhost:8001`) |
| `AI_SERVICE_TIMEOUT_MS` | No | `8000` | Timeout in ms for optional AI service requests |

## Setup & Commands

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
```

| Script | Description |
|---|---|
| `npm run dev` | Start NestJS in watch mode (`http://localhost:3000/api/health`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled output (`node dist/main.js`) |
| `npm run lint` | Type-check (`tsc --noEmit`) |
| `npm test` | Run unit, rule, and NestJS DI tests (`tsx --test "src/**/*.test.ts"`) |
| `npm run prisma:generate` | Regenerate Prisma Client |
| `npm run prisma:migrate` | Run Prisma migrations (`prisma migrate dev`) |
| `npm run prisma:push` | Push schema directly to PostgreSQL |
| `npm run prisma:seed` | Seed baseline activities, foods, knowledge sources, and demo profile |

## API Endpoints (`/api`)

- **Health**: `GET /health`
- **Auth & Profile**: `POST /auth/register`, `POST /auth/login`, `POST /auth/demo`, `GET /profile`, `PUT /profile/wellness`, `PATCH /profile/notifications`, `GET /notifications/schedule`
- **Routine & Activities**: `GET /routine`, `PUT /routine`, `GET /activities`
- **Exercise**: `GET /recommendations`, `POST /recommendations/refresh`, `POST /recommendations/:id/action`, `GET /activity-logs`, `POST /activity-logs`
- **Nutrition**: `GET /foods`, `GET /meals`, `POST /meals`, `DELETE /meals/:id`
- **Wellness**: `GET /wellness/history`, `GET /wellness/summary`, `POST /wellness/vitals`, `POST /wellness/sleep`, `POST /wellness/mood`
- **Assistant**: `GET /knowledge-sources`, `GET /assistant/sessions`, `GET /assistant/sessions/:id/messages`, `POST /assistant/chat`
