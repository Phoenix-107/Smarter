# Bango Bie

Bango Bie is a personal, time-aware wellness assistant built around a mobile client, a modular NestJS API backed by PostgreSQL and Prisma, and an optional lightweight FastAPI intelligence service connected to a provider-agnostic external LLM API.

## System Architecture

```mermaid
flowchart LR
  Mobile["Expo / React Native Client<br/>(JWT + expo-secure-store, Expo Notifications)"] -->|HTTPS / REST + Bearer JWT| API["NestJS + TypeScript API<br/>(/api/*)"]
  API -->|Prisma ORM| DB["PostgreSQL"]
  API -.->|"Optional (AI_SERVICE_URL)"| AI["Python + FastAPI AI Service"]
  API -->|OpenAI-compatible HTTP| LLM["External LLM API"]
  AI -->|OpenAI-compatible HTTP| LLM
```

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Mobile Client | React Native + Expo Router | Cross-platform mobile & web UI |
| Notifications | `expo-notifications` | Time-based reminders respecting user quiet hours |
| Backend API | NestJS + TypeScript | Business logic, validation, and REST services |
| Database | PostgreSQL | User profiles, routines, logs, recommendations, and chat history |
| ORM | Prisma | Schema management, migrations, and typed DB access |
| Authentication | JWT + `expo-secure-store` | Protected endpoints and secure mobile token storage |
| AI Service (Optional) | Python + FastAPI | Lightweight optional recommendation scoring and LLM proxy |
| LLM | External LLM API | Conversational wellness assistant (OpenAI-compatible endpoint) |

## Repository Layout

| Directory / File | Description | Documentation |
|---|---|---|
| `api/` | NestJS + TypeScript REST API and Prisma schema/seed | [api/README.md](./api/README.md) |
| `client/` | Expo Router + React Native mobile application | [client/README.md](./client/README.md) |
| `ai-service/` | Optional lightweight Python + FastAPI intelligence service | [ai-service/README.md](./ai-service/README.md) |
| `docker-compose.yml` | Local PostgreSQL container and optional `ai` profile | — |

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d postgres
```

### 2. Configure and Run the Backend API

```bash
cd api
cp .env.example .env      # configure DATABASE_URL, JWT_SECRET, and LLM_* variables
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev               # http://localhost:3000/api/health
```

### 3. (Optional) Run the Lightweight AI Service

If you want to run recommendation scoring and LLM calls through the separate FastAPI service:

```bash
docker compose --profile ai up -d ai-service
```

Then set `AI_SERVICE_URL="http://localhost:8001"` in `api/.env`. Leave `AI_SERVICE_URL` empty to run the NestJS API standalone.

### 4. Run the Mobile App

```bash
cd client
cp .env.example .env      # set EXPO_PUBLIC_API_URL
npm install
npx expo start
```

## Verification

```bash
# Backend lint, build, and unit/DI tests
npm --prefix api run lint
npm --prefix api run build
npm --prefix api test

# Optional AI service syntax check
python -m py_compile ai-service/app/main.py
```

## License

See [LICENSE](./LICENSE).
