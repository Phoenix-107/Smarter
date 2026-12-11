import test from 'node:test';
import assert from 'node:assert/strict';
import { ConfigService } from '@nestjs/config';
import { AiClientService } from '../ai-client/ai-client.service';
import type { KnowledgeSourceDto } from './assistant.dto';
import { checkClinicalSafetyGuardrail, retrieveRelevantKnowledge } from './assistant.rules';
import { AssistantService } from './assistant.service';
import { validateSendChatMessageDto } from './assistant.validation';

test('clinical safety guardrails block medication prescriptions and diagnoses', () => {
  const medAsk = checkClinicalSafetyGuardrail('Should I double my blood pressure medication dosage tonight?');
  assert.equal(medAsk.blocked, true);
  assert.equal(medAsk.reason, 'medication');
  assert.match(medAsk.reply ?? '', /cannot prescribe, recommend, or modify medications/i);

  const diagAsk = checkClinicalSafetyGuardrail('Can you diagnose me based on my blood pressure readings?');
  assert.equal(diagAsk.blocked, true);
  assert.equal(diagAsk.reason, 'diagnosis');
  assert.match(diagAsk.reply ?? '', /cannot provide a medical diagnosis/i);

  const safeAsk = checkClinicalSafetyGuardrail('What gentle stretches help morning back stiffness?');
  assert.equal(safeAsk.blocked, false);
});

test('knowledge source retrieval matches relevant approved wellness guidance and service enforces guardrails', async () => {
  const validMsg = validateSendChatMessageDto({ message: 'How can I improve my sleep and evening recovery?' });
  assert.equal(validMsg.valid, true);

  const sources: KnowledgeSourceDto[] = [
    {
      id: 'ks_who_movement',
      topic: 'Physical Activity',
      title: 'Global Guidelines on Physical Activity',
      organization: 'WHO',
      summary: 'Weekly movement guidance.',
      guidancePoints: ['Short bouts count.'],
      keywords: ['exercise', 'walking', 'mobility'],
    },
    {
      id: 'ks_sleep_hygiene',
      topic: 'Sleep & Recovery',
      title: 'Healthy Sleep Duration Guidance',
      organization: 'CDC',
      summary: 'Regular sleep schedules.',
      guidancePoints: ['7-9 hours nightly.'],
      keywords: ['sleep', 'bedtime', 'recovery'],
    },
  ];

  const sleepMatches = retrieveRelevantKnowledge('trouble with sleep and bedtime recovery', sources, 2);
  assert.ok(sleepMatches.some((s) => s.id === 'ks_sleep_hygiene'));

  const now = new Date();
  const mockPrisma = {
    chatSession: {
      create: async ({ data }: { data: { id: string; userId: string; title: string } }) => ({
        ...data,
        createdAt: now,
        updatedAt: now,
      }),
      update: async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        userId: 'usr_1',
        title: 'Medication question',
        createdAt: now,
        updatedAt: now,
      }),
    },
    chatMessage: {
      create: async ({ data }: { data: Record<string, unknown> }) => ({
        ...data,
        createdAt: now,
      }),
    },
    knowledgeSource: {
      findMany: async () => sources,
    },
  };

  const aiClient = new AiClientService(new ConfigService({}));
  const service = new AssistantService(
    mockPrisma as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    aiClient
  );

  const blockedTurn = await service.sendMessage('usr_1', {
    message: 'Should I increase my lisinopril medication dose?',
  });
  assert.match(blockedTurn.assistantMessage.content, /cannot prescribe, recommend, or modify medications/i);
  assert.ok(blockedTurn.assistantMessage.citations.length >= 1);
});

test('AiClientService uses configured OpenAI-compatible external LLM endpoint without vendor lock-in', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  let capturedAuth = '';
  let capturedModel = '';

  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(url);
    const headers = init?.headers as Record<string, string>;
    capturedAuth = headers?.Authorization || '';
    const body = JSON.parse(String(init?.body || '{}')) as { model: string };
    capturedModel = body.model;
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: 'Try a 10-minute gentle walk after lunch.' } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const config = new ConfigService({
      LLM_API_URL: 'https://example-llm.test/v1/chat/completions',
      LLM_API_KEY: 'test-key-123',
      LLM_MODEL: 'open-model-7b',
    });
    const aiClient = new AiClientService(config);
    const reply = await aiClient.generateWellnessReply({
      systemInstruction: 'Be helpful',
      userPrompt: 'What should I do at lunch?',
    });

    assert.equal(capturedUrl, 'https://example-llm.test/v1/chat/completions');
    assert.equal(capturedAuth, 'Bearer test-key-123');
    assert.equal(capturedModel, 'open-model-7b');
    assert.equal(reply, 'Try a 10-minute gentle walk after lunch.');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
