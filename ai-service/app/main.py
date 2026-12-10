from __future__ import annotations

import os
import re
from typing import List, Optional

import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Bango Bie Optional AI Service", version="0.1.0")


class RoutineWindow(BaseModel):
    id: str
    label: str
    start: str
    end: str
    preferredEnvironment: str


class ActivityCandidate(BaseModel):
    id: str
    title: str
    environment: str
    durationMinutes: int
    intensity: str
    benefitSummary: str


class ScoreRequest(BaseModel):
    activityLevel: str
    lowRecoveryMode: bool = False
    availableWindows: List[RoutineWindow] = Field(default_factory=list)
    candidates: List[ActivityCandidate] = Field(default_factory=list)
    skippedIds: List[str] = Field(default_factory=list)


class ScorePick(BaseModel):
    windowId: str
    activityId: str
    durationMinutes: int
    reason: str


class ScoreResponse(BaseModel):
    picks: List[ScorePick]


class AssistantRequest(BaseModel):
    system_instruction: str
    user_prompt: str


class AssistantResponse(BaseModel):
    reply: str


def _to_minutes(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def score_windows(req: ScoreRequest) -> List[ScorePick]:
    if not req.candidates or not req.availableWindows:
        return []

    skipped = set(req.skippedIds)
    used: set[str] = set()
    picks: List[ScorePick] = []

    for win in req.availableWindows:
        try:
            capacity = max(8, _to_minutes(win.end) - _to_minutes(win.start))
        except ValueError:
            capacity = 20

        pool = [c for c in req.candidates if c.id not in used] or req.candidates

        def rank(act: ActivityCandidate) -> int:
            score = 0
            if act.environment == win.preferredEnvironment:
                score += 30
            if act.durationMinutes <= capacity:
                score += 25
            if req.lowRecoveryMode:
                score += 25 if act.intensity == "low" else (10 if act.intensity == "moderate" else -20)
            elif req.activityLevel in ("sedentary", "light"):
                score += 20 if act.intensity == "low" else (12 if act.intensity == "moderate" else -15)
            else:
                score += 20 if act.intensity == "moderate" else (15 if act.intensity == "vigorous" else 8)
            if act.id in skipped:
                score -= 15
            return score

        chosen = max(pool, key=rank)
        used.add(chosen.id)
        adapted_duration = min(chosen.durationMinutes, capacity)
        note = (
            "Intensity softened to support recovery based on your recent check-in."
            if req.lowRecoveryMode
            else chosen.benefitSummary
        )
        picks.append(
            ScorePick(
                windowId=win.id,
                activityId=chosen.id,
                durationMinutes=adapted_duration,
                reason=f"Timed for your {win.label} ({win.start}–{win.end}) in your {chosen.environment} setting. {note}",
            )
        )

    return picks


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "bango-bie-ai"}


@app.post("/v1/recommendations/score", response_model=ScoreResponse)
async def score_recommendations(req: ScoreRequest) -> ScoreResponse:
    return ScoreResponse(picks=score_windows(req))


@app.post("/v1/assistant/respond", response_model=AssistantResponse)
async def assistant_respond(req: AssistantRequest) -> AssistantResponse:
    api_url = os.getenv("LLM_API_URL").strip()
    api_key = os.getenv("LLM_API_KEY", "").strip()
    model = os.getenv("LLM_MODEL").strip()

    is_local = bool(re.match(r"^https?://(localhost|127\.0\.0\.1|host\.docker\.internal)(:\d+)?\b", api_url, re.I))
    if not api_key and not is_local:
        raise HTTPException(
            status_code=503,
            detail="External LLM API key is not configured on AI service.",
        )

    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    payload = {
        "model": model,
        "temperature": 0.4,
        "messages": [
            {"role": "system", "content": req.system_instruction},
            {"role": "user", "content": req.user_prompt},
        ],
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(api_url, json=payload, headers=headers)

    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"External LLM API error ({resp.status_code})")

    data = resp.json()
    choices = data.get("choices") or []
    content: Optional[str] = choices[0].get("message", {}).get("content") if choices else None
    if not content or not content.strip():
        raise HTTPException(status_code=502, detail="External LLM API returned an empty response.")

    return AssistantResponse(reply=content.strip())