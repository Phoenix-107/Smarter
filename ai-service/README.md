# Bango Bie Optional AI Service

A lightweight, optional Python + FastAPI intelligence service kept intentionally minimal (`fastapi`, `uvicorn`, `httpx`, `pydantic`).

The NestJS API (`../api`) works standalone without this service. When `AI_SERVICE_URL` is configured in `api/.env`, the NestJS backend delegates activity-window scoring and external LLM prompt execution here (with automatic fallback to NestJS if unreachable).

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Service health check (`{"status": "ok", "service": "bango-bie-ai"}`) |
| `POST` | `/v1/recommendations/score` | Readiness-aware scoring of safe activities across routine windows |
| `POST` | `/v1/assistant/respond` | Proxies grounded system + user prompts to an OpenAI-compatible External LLM API |

## Environment Variables

Copy `.env.example` to `.env`:

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8001` | Uvicorn listening port |
| `LLM_API_URL` | `https://api.openai.com/v1/chat/completions` | OpenAI-compatible Chat Completions endpoint |
| `LLM_API_KEY` | `""` | API key for the external LLM provider (optional for local endpoints) |
| `LLM_MODEL` | `gpt-4o-mini` | Model name passed to the LLM endpoint |

## Run Locally

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 0.0.0.0 --port 8001
```

## Run with Docker

From the repository root:

```bash
docker compose --profile ai up -d ai-service
```
