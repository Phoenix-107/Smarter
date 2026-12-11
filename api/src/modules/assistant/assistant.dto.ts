export interface KnowledgeCitationDto {
  id: string;
  title: string;
  organization: string;
}

export interface KnowledgeSourceDto {
  id: string;
  topic: string;
  title: string;
  organization: string;
  summary: string;
  guidancePoints: string[];
  keywords: string[];
}

export interface ChatSessionDto {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageDto {
  id: string;
  sessionId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  citations: KnowledgeCitationDto[];
  safetyNotice: string | null;
  createdAt: string;
}

export interface SendChatMessageDto {
  sessionId?: string;
  message: string;
}
