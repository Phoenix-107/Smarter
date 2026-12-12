# Smarter

A personal, time-aware wellness assistant. It records routine, activity, meals, sleep and mood, turns them into timed recommendations and habit insights, and offers a chat assistant that answers from curated wellness guidance and the user's own history.

## Architecture

```mermaid
flowchart LR
  Mobile["Expo / React Native app<br/>(JWT in secure storage, local notifications)"] -->|HTTPS + Bearer JWT| API["NestJS API (/api/*)<br/>Fly.io"]
  API -->|Prisma| DB[("PostgreSQL<br/>Neon")]
  API -->|"OpenAI-compatible HTTP"| LLM["Google Gemini"]
  API -.->|"optional (AI_SERVICE_URL)"| AI["FastAPI AI service"]
  AI -->|"OpenAI-compatible HTTP"| LLM
```

## Stack

| Layer | Technology |
|---|---|
| Mobile client | React Native, Expo Router, `expo-secure-store`, `expo-notifications` |
| API | NestJS (TypeScript), Node 22.5+ |
| Database | PostgreSQL via Prisma 6 |
| Auth | JWT, `scrypt` password hashing |
| LLM | Gemini through its OpenAI-compatible endpoint |
| AI service (optional) | Python, FastAPI |

## Repository layout

| Path | Contents | Docs |
|---|---|---|
| `api/` | REST API, Prisma schema, seed data | [api/README.md](./api/README.md) |
| `client/` | Mobile app | [client/README.md](./client/README.md) |
| `ai-service/` | Optional scoring / LLM proxy service | [ai-service/README.md](./ai-service/README.md) |
| `docker-compose.yml` | Local PostgreSQL and optional `ai` profile | — |

## Run locally

```bash
docker compose up -d postgres

cd api
cp .env.example .env            # set DATABASE_URL, JWT_SECRET, LLM_*
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run build && npm start      # http://localhost:3000/api/health

cd ../client
cp .env.example .env            # set EXPO_PUBLIC_API_URL
npm install
npx expo install --fix
npx expo start
```

Use `npm run build && npm start` for the API: `npm run dev` runs under `tsx`, which breaks NestJS dependency injection (see [api/README.md](./api/README.md#troubleshooting)).

Optional AI service: `docker compose --profile ai up -d ai-service`, then set `AI_SERVICE_URL=http://localhost:8001` in `api/.env`.

## Configuration

| Where | File / store | Holds |
|---|---|---|
| API (local) | `api/.env` | Database, JWT, LLM key and model |
| API (hosted) | `fly secrets set ...` | The same values, never committed |
| App (local) | `client/.env` | `EXPO_PUBLIC_API_URL` |
| App (APK build) | EAS environment variables | `EXPO_PUBLIC_API_URL` for `preview` / `production` |

`EXPO_PUBLIC_*` values are compiled into the app and are visible to anyone. Never put secrets in them.

## Deploy and release

1. **API:** deploy to Fly.io with a Neon database ([api/README.md](./api/README.md#deploy-to-flyio)).
2. **App:** build an APK with EAS pointing at the deployed API ([client/README.md](./client/README.md#build-an-apk)).
3. **Play Store:** build the `production` profile for an `.aab` and submit it.

## Verify

```bash
npm --prefix api run lint
npm --prefix api run build
npm --prefix api test
python -m py_compile ai-service/app/main.py    # optional
```

## Status

Version 1 (profile, routine, logging, rule-based recommendations, reminders) is working. Version 2 (assistant, retrieval, history awareness) is partial. Known gaps:

- Knowledge retrieval is keyword matching over a small seeded set of guidance summaries.
- Reminders are scheduled on the device only, and there is no user timezone (the server uses UTC dates).
- Safety guardrails are pattern-based and cover input only.
- No rate limiting on auth or chat endpoints.
- No consent, data-export or account-deletion flow for health data.

## License

See [LICENSE](./LICENSE).
