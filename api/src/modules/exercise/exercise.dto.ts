export type RecommendationStatus = 'pending' | 'accepted' | 'completed' | 'postponed' | 'dismissed';
export type RecommendationAction = 'accept' | 'complete' | 'postpone' | 'dismiss';

export interface RecommendationDto {
  id: string;
  userId: string;
  activityId: string;
  activityTitle: string;
  category: string;
  environment: string;
  intensity: string;
  imageUrl: string | null;
  scheduledWindow: string;
  targetDate: string;
  reason: string;
  instructions: string[];
  durationMinutes: number;
  status: RecommendationStatus;
  adaptationNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecommendationActionDto {
  action: RecommendationAction;
  postponeWindow?: string;
  perceivedEffort?: number;
  notes?: string;
}

export interface ActivityLogDto {
  id: string;
  userId: string;
  recommendationId: string | null;
  activityId: string;
  activityTitle: string;
  status: 'completed' | 'skipped' | 'postponed';
  durationMinutes: number;
  perceivedEffort: number | null;
  notes: string | null;
  loggedAt: string;
}

export interface LogCustomActivityDto {
  activityId: string;
  status: 'completed' | 'skipped';
  durationMinutes: number;
  perceivedEffort?: number;
  notes?: string;
}
