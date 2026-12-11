import { Injectable, Logger, ServiceUnavailableException, BadGatewayException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface LlmChatInput {
  systemInstruction: string;
  userPrompt: string;
}

export interface OptionalAiScoreInput {
  activityLevel: string;
  lowRecoveryMode: boolean;
  availableWindows: Array<{ id: string; label: string; start: string; end: string; preferredEnvironment: string }>;
  candidates: Array<{ id: string; title: string; environment: string; durationMinutes: number; intensity: string; benefitSummary: string }>;
  skippedIds: string[];
}

export interface OptionalAiScorePick {
  windowId: string;
  activityId: string;
  durationMinutes: number;
  reason?: string;
}

/**
 * Provider-agnostic External LLM API client with optional delegation to the
 * lightweight Python + FastAPI AI service when AI_SERVICE_URL is configured.
 */
@Injectable()
export class AiClientService {
  private readonly logger = new Logger(AiClientService.name);

  constructor(private readonly config: ConfigService) {}

  private get aiServiceUrl(): string | null {
    const raw = this.config.get<string>('AI_SERVICE_URL')?.trim();
    return raw ? raw.replace(/\/+$/, '') : null;
  }

  private get aiServiceTimeoutMs(): number {
    const raw = Number(this.config.get<string>('AI_SERVICE_TIMEOUT_MS') || 8000);
    return Number.isFinite(raw) && raw >= 500 ? raw : 8000;
  }

  async getHealthStatus(): Promise<{ configured: boolean; status: 'disabled' | 'ok' | 'unreachable' }> {
    const baseUrl = this.aiServiceUrl;
    if (!baseUrl) {
      return { configured: false, status: 'disabled' };
    }
    try {
      const res = await fetch(`${baseUrl}/health`, {
        signal: AbortSignal.timeout(Math.min(this.aiServiceTimeoutMs, 2500)),
      });
      return { configured: true, status: res.ok ? 'ok' : 'unreachable' };
    } catch {
      return { configured: true, status: 'unreachable' };
    }
  }

  /**
   * Optional lightweight FastAPI hook for recommendation ranking.
   * Returns null if AI_SERVICE_URL is not configured or unreachable, letting NestJS fall back cleanly.
   */
  async scoreRecommendationsViaAiService(input: OptionalAiScoreInput): Promise<OptionalAiScorePick[] | null> {
    const baseUrl = this.aiServiceUrl;
    if (!baseUrl) return null;

    try {
      const res = await fetch(`${baseUrl}/v1/recommendations/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(this.aiServiceTimeoutMs),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { picks?: OptionalAiScorePick[] };
      return Array.isArray(data.picks) ? data.picks : null;
    } catch (err) {
      this.logger.warn(`Optional AI service unreachable for scoring; falling back to local rules: ${(err as Error).message}`);
      return null;
    }
  }

  /**
   * Generates a conversational wellness reply.
   * 1) If AI_SERVICE_URL is configured and reachable, delegates to the lightweight FastAPI AI service.
   * 2) Otherwise calls the configured External LLM API directly (OpenAI-compatible Chat Completions).
   */
  async generateWellnessReply(input: LlmChatInput): Promise<string> {
    const baseUrl = this.aiServiceUrl;
    if (baseUrl) {
      try {
        const res = await fetch(`${baseUrl}/v1/assistant/respond`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: input.systemInstruction,
            user_prompt: input.userPrompt,
          }),
          signal: AbortSignal.timeout(Math.max(this.aiServiceTimeoutMs, 15000)),
        });
        if (res.ok) {
          const data = (await res.json()) as { reply?: string };
          if (data.reply?.trim()) return data.reply.trim();
        }
      } catch (err) {
        this.logger.warn(`Optional AI service failed; falling back to direct LLM API: ${(err as Error).message}`);
      }
    }

    return this.callExternalLlmApi(input);
  }

  async callExternalLlmApi(input: LlmChatInput): Promise<string> {
    const apiUrl = (this.config.get<string>('LLM_API_URL') || 'https://api.openai.com/v1/chat/completions').trim();
    const apiKey = this.config.get<string>('LLM_API_KEY')?.trim() || '';
    const model = (this.config.get<string>('LLM_MODEL') || 'gpt-4o-mini').trim();

    const isLocalEndpoint = /^https?:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal)(:\d+)?\b/i.test(apiUrl);
    if (!apiKey && !isLocalEndpoint) {
      throw new ServiceUnavailableException(
        'External LLM API key is not configured. Set LLM_API_KEY (and LLM_API_URL / LLM_MODEL) in .env.'
      );
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.4,
          messages: [
            { role: 'system', content: input.systemInstruction },
            { role: 'user', content: input.userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(20000),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string } | string;
      };

      if (!res.ok) {
        const msg =
          typeof payload.error === 'string'
            ? payload.error
            : payload.error?.message || `External LLM API returned HTTP ${res.status}`;
        throw new BadGatewayException(`Assistant service error: ${msg}`);
      }

      const text = payload.choices?.[0]?.message?.content?.trim();
      if (!text) {
        throw new BadGatewayException('The wellness assistant returned an empty response.');
      }
      return text;
    } catch (err) {
      if (err instanceof ServiceUnavailableException || err instanceof BadGatewayException) {
        throw err;
      }
      throw new BadGatewayException(`Assistant service error: ${(err as Error).message}`);
    }
  }
}
