import type { KnowledgeCitationDto, KnowledgeSourceDto } from './assistant.dto';

const MEDICATION_ACTION_RE =
  /\b(prescribe|prescription|dosage|dose|double my|increase my|stop taking|taper|mg of|milligram|antibiotic|statin|metformin|lisinopril|insulin|ibuprofen|ssri|medication|medicine|pill|drug)\b/i;

const MEDICATION_INTENT_RE =
  /\b(take|stop|change|adjust|increase|decrease|double|prescribe|recommend|should i|can i|what dose)\b/i;

const DIAGNOSIS_ASK_RE =
  /\b(diagnose me|do i have|am i diabetic|do i have hypertension|what disease|diagnose my)\b/i;

export function checkClinicalSafetyGuardrail(message: string): {
  blocked: boolean;
  reason?: 'medication' | 'diagnosis';
  reply?: string;
  safetyNotice?: string;
} {
  if (MEDICATION_ACTION_RE.test(message) && MEDICATION_INTENT_RE.test(message)) {
    return {
      blocked: true,
      reason: 'medication',
      reply:
        'I cannot prescribe, recommend, or modify medications or dosages. Medication decisions require a licensed physician or pharmacist who knows your full clinical history. If you would like, we can focus on safe daily habits—such as gentle movement, sleep consistency, or balanced nutrition—to discuss alongside your care plan.',
      safetyNotice: 'Clinical boundary: No medication prescriptions or dosage changes.',
    };
  }

  if (DIAGNOSIS_ASK_RE.test(message)) {
    return {
      blocked: true,
      reason: 'diagnosis',
      reply:
        'I cannot provide a medical diagnosis from self-logged readings or symptoms. Please share your recorded trends with a qualified healthcare clinician for an accurate evaluation. In the meantime, I can share general educational guidance from approved wellness references or help you adjust your daily routine.',
      safetyNotice: 'Clinical boundary: No medical diagnosis based on measurements.',
    };
  }

  return { blocked: false };
}

export function retrieveRelevantKnowledge(
  query: string,
  sources: KnowledgeSourceDto[],
  limit = 2
): KnowledgeSourceDto[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const scored = sources.map((src) => {
    let score = 0;
    const haystack = `${src.topic} ${src.title} ${src.summary} ${src.keywords.join(' ')}`.toLowerCase();
    for (const kw of src.keywords) {
      if (query.toLowerCase().includes(kw.toLowerCase())) {
        score += 4;
      }
    }
    for (const tok of tokens) {
      if (haystack.includes(tok)) {
        score += 1;
      }
    }
    return { src, score };
  });

  const matched = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.src);

  return matched.length > 0 ? matched : sources.slice(0, 1);
}

export function toCitations(sources: KnowledgeSourceDto[]): KnowledgeCitationDto[] {
  return sources.map((s) => ({
    id: s.id,
    title: s.title,
    organization: s.organization,
  }));
}
