import crypto from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { ChatMessage, ChatSession, KnowledgeSource, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AiClientService } from '../ai-client/ai-client.service';
import { ExerciseService } from '../exercise/exercise.service';
import { assertRecordOwnership } from '../profile/profile.rules';
import { ProfileService } from '../profile/profile.service';
import { RoutineService } from '../routine/routine.service';
import { WellnessService } from '../wellness/wellness.service';
import type {
  ChatMessageDto,
  ChatSessionDto,
  KnowledgeCitationDto,
  KnowledgeSourceDto,
  SendChatMessageDto,
} from './assistant.dto';
import { checkClinicalSafetyGuardrail, retrieveRelevantKnowledge, toCitations } from './assistant.rules';

function mapKnowledge(row: KnowledgeSource): KnowledgeSourceDto {
  return {
    id: row.id,
    topic: row.topic,
    title: row.title,
    organization: row.organization,
    summary: row.summary,
    guidancePoints: row.guidancePoints,
    keywords: row.keywords,
  };
}

function mapSession(row: ChatSession): ChatSessionDto {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapMessage(row: ChatMessage): ChatMessageDto {
  return {
    id: row.id,
    sessionId: row.sessionId,
    userId: row.userId,
    role: row.role as 'user' | 'assistant',
    content: row.content,
    citations: (row.citations as unknown as KnowledgeCitationDto[]) || [],
    safetyNotice: row.safetyNotice,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class AssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService,
    private readonly routineService: RoutineService,
    private readonly exerciseService: ExerciseService,
    private readonly wellnessService: WellnessService,
    private readonly aiClient: AiClientService
  ) {}

  async listKnowledgeSources(): Promise<KnowledgeSourceDto[]> {
    const rows = await this.prisma.knowledgeSource.findMany({ orderBy: { topic: 'asc' } });
    return rows.map(mapKnowledge);
  }

  async listSessions(userId: string): Promise<ChatSessionDto[]> {
    const rows = await this.prisma.chatSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(mapSession);
  }

  async getMessages(userId: string, sessionId: string): Promise<ChatMessageDto[]> {
    const session = await this.prisma.chatSession.findUnique({ where: { id: sessionId } });
    if (!session) {
      throw new NotFoundException('Chat session not found.');
    }
    assertRecordOwnership(session.userId, userId);

    const rows = await this.prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(mapMessage);
  }

  async sendMessage(
    userId: string,
    dto: SendChatMessageDto
  ): Promise<{ session: ChatSessionDto; userMessage: ChatMessageDto; assistantMessage: ChatMessageDto }> {
    let session: ChatSession | null = null;

    if (dto.sessionId) {
      session = await this.prisma.chatSession.findUnique({ where: { id: dto.sessionId } });
      if (!session) {
        throw new NotFoundException('Chat session not found.');
      }
      assertRecordOwnership(session.userId, userId);
    } else {
      const id = `chat_${crypto.randomUUID().slice(0, 12)}`;
      const title = dto.message.length > 48 ? `${dto.message.slice(0, 45)}...` : dto.message;
      session = await this.prisma.chatSession.create({
        data: { id, userId, title },
      });
    }

    const userMsgRow = await this.prisma.chatMessage.create({
      data: {
        id: `msg_${crypto.randomUUID().slice(0, 12)}`,
        sessionId: session.id,
        userId,
        role: 'user',
        content: dto.message,
        citations: [],
        safetyNotice: null,
      },
    });

    const allSources = await this.listKnowledgeSources();
    const matchedSources = retrieveRelevantKnowledge(dto.message, allSources, 2);
    const citations = toCitations(matchedSources);

    const guard = checkClinicalSafetyGuardrail(dto.message);
    let replyText: string;
    let safetyNotice: string | null = null;

    if (guard.blocked && guard.reply) {
      replyText = guard.reply;
      safetyNotice = guard.safetyNotice ?? null;
    } else {
      replyText = await this.generateContextualWellnessResponse(userId, session.id, dto.message, matchedSources);
      safetyNotice = 'Grounded in approved wellness guidance. Non-diagnostic; does not prescribe or alter medication.';
    }

    const assistantMsgRow = await this.prisma.chatMessage.create({
      data: {
        id: `msg_${crypto.randomUUID().slice(0, 12)}`,
        sessionId: session.id,
        userId,
        role: 'assistant',
        content: replyText,
        citations: citations as unknown as Prisma.InputJsonValue,
        safetyNotice,
      },
    });

    const updatedSession = await this.prisma.chatSession.update({
      where: { id: session.id },
      data: { updatedAt: new Date() },
    });

    return {
      session: mapSession(updatedSession),
      userMessage: mapMessage(userMsgRow),
      assistantMessage: mapMessage(assistantMsgRow),
    };
  }

  private async generateContextualWellnessResponse(
    userId: string,
    sessionId: string,
    userPrompt: string,
    knowledge: KnowledgeSourceDto[]
  ): Promise<string> {
    const [user, profile, routine, summary, recs, historyRows] = await Promise.all([
      this.profileService.getUserById(userId),
      this.profileService.getProfile(userId),
      this.routineService.getRoutine(userId),
      this.wellnessService.getSummary(userId),
      this.exerciseService.getRecommendations(userId),
      this.prisma.chatMessage.findMany({
        where: { sessionId },
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: { role: true, content: true },
      }),
    ]);

    const pendingRecs = recs.filter((r) => r.status === 'pending' || r.status === 'accepted').slice(0, 3);
    const recentHistory = [...historyRows]
      .reverse()
      .map((m) => `${m.role === 'user' ? 'User' : 'Bango Bie'}: ${m.content}`)
      .join('\n');

    const knowledgeBlock = knowledge
      .map((k) => `- [${k.title} — ${k.organization}]: ${k.summary} Key points: ${k.guidancePoints.join(' ')}`)
      .join('\n');

    const systemInstruction = `You are Bango Bie, a warm, practical, time-aware personal wellness assistant.
Follow these strict rules:
1. Tailor guidance directly to the user's actual schedule, available environments/equipment, physical limitations, and recent wellness trends.
2. Ground advice in the approved wellness knowledge provided below and reference the organization naturally when helpful.
3. NEVER diagnose any medical condition or interpret vital measurements as a diagnosis.
4. NEVER prescribe, recommend, start, stop, or adjust any medication or supplement dosage.
5. Keep your reply concise (2-4 short paragraphs or bullet points, under 180 words), actionable, encouraging, and directly tied to their real context.`;

    const contextPrompt = `User Profile:
- Name: ${user.fullName} (Age ${user.age})
- Primary Goal: ${profile?.primaryGoal ?? 'General wellness'}
- Activity Level: ${profile?.activityLevel ?? 'moderate'}
- Environments: ${profile?.availableEnvironments.join(', ') ?? 'home'}
- Equipment: ${profile?.availableEquipment.join(', ') ?? 'none'}
- Physical Limitations: ${profile?.physicalLimitations.length ? profile.physicalLimitations.join(', ') : 'none reported'}
- Daily Routine: Wake ${routine?.wakeTime ?? '07:00'}, Sleep ${routine?.sleepTime ?? '22:30'}, Windows: ${routine?.availableWindows.map((w) => `${w.label} (${w.start}-${w.end} @ ${w.preferredEnvironment})`).join('; ') ?? 'Not set'}

Recent 7-Day Wellness Summary:
- Weekly Completed Activities: ${summary.weeklyCompletedActivities} (${summary.weeklyActivityMinutes} mins)
- Avg Sleep: ${summary.averageSleepHours ?? 'N/A'} hrs | Avg Mood: ${summary.averageMoodScore ?? 'N/A'}/5 | Avg Stress: ${summary.averageStressLevel ?? 'N/A'}/5
- Today Calories: ${summary.todayCalories}/${summary.dailyCalorieTarget} kcal
- Today Pending Recommendations: ${pendingRecs.map((r) => `${r.activityTitle} (${r.durationMinutes}m at ${r.scheduledWindow})`).join(', ') || 'None'}
- Pattern Notes: ${summary.habitInsights.join(' ')}

Approved Knowledge References:
${knowledgeBlock}

Recent Conversation:
${recentHistory}

Current User Question:
${userPrompt}`;

    return this.aiClient.generateWellnessReply({
      systemInstruction,
      userPrompt: contextPrompt,
    });
  }
}
