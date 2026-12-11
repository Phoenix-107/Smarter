import test from 'node:test';
import assert from 'node:assert/strict';
import type { WellnessProfileDto } from '../profile/profile.dto';
import type { ActivityCatalogDto, DailyRoutineDto } from '../routine/routine.dto';
import { generatePersonalizedRecommendations, resolveRecommendationTransition } from './exercise.rules';

const profile: WellnessProfileDto = {
  id: 'wp_1',
  userId: 'usr_1',
  primaryGoal: 'Daily energy',
  activityLevel: 'moderate',
  availableEnvironments: ['home', 'outdoor'],
  availableEquipment: ['mat', 'none'],
  physicalLimitations: ['knee_pain'],
  dietaryPreferences: [],
  dailyCalorieTarget: 2000,
  notificationEnabled: true,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  reminderCategories: ['exercise'],
  onboardingCompleted: true,
  updatedAt: new Date().toISOString(),
};

const routine: DailyRoutineDto = {
  id: 'dr_1',
  userId: 'usr_1',
  wakeTime: '07:00',
  sleepTime: '22:30',
  workScheduleType: 'hybrid_desk',
  availableWindows: [
    { id: 'w1', label: 'Morning', start: '07:20', end: '07:50', preferredEnvironment: 'home' },
    { id: 'w2', label: 'Midday', start: '12:30', end: '13:15', preferredEnvironment: 'outdoor' },
  ],
  updatedAt: new Date().toISOString(),
};

const catalog: ActivityCatalogDto[] = [
  {
    id: 'act_1',
    title: 'Spine Mobility',
    category: 'mobility',
    environment: 'home',
    requiredEquipment: ['mat'],
    contraindications: [],
    durationMinutes: 12,
    intensity: 'low',
    caloriesEstimate: 45,
    instructions: ['Breathe', 'Stretch'],
    benefitSummary: 'Relieves stiffness',
    imageUrl: null,
  },
  {
    id: 'act_2',
    title: 'Park Walk',
    category: 'cardio',
    environment: 'outdoor',
    requiredEquipment: ['none'],
    contraindications: ['severe_ankle_injury'],
    durationMinutes: 25,
    intensity: 'moderate',
    caloriesEstimate: 140,
    instructions: ['Walk briskly'],
    benefitSummary: 'Boosts stamina',
    imageUrl: null,
  },
  {
    id: 'act_3',
    title: 'Tempo Run',
    category: 'cardio',
    environment: 'outdoor',
    requiredEquipment: ['none'],
    contraindications: ['knee_pain'],
    durationMinutes: 28,
    intensity: 'vigorous',
    caloriesEstimate: 290,
    instructions: ['Run intervals'],
    benefitSummary: 'VO2 max',
    imageUrl: null,
  },
];

test('personalized recommendations exclude limitations and include instructions + duration', () => {
  const specs = generatePersonalizedRecommendations(profile, routine, catalog, {
    latestSleepHours: 5.8,
    latestStressLevel: 4,
    recentLogs: [],
  });

  assert.equal(specs.length, 2);
  for (const s of specs) {
    assert.ok(s.durationMinutes > 0);
    assert.ok(s.activity.instructions.length > 0);
    assert.equal(s.activity.contraindications.includes('knee_pain'), false);
    assert.equal(profile.availableEnvironments.includes(s.activity.environment), true);
  }
});

test('recommendation lifecycle accepts, postpones, completes, and blocks re-completion', () => {
  assert.equal(resolveRecommendationTransition('pending', 'accept'), 'accepted');
  assert.equal(resolveRecommendationTransition('accepted', 'complete'), 'completed');
  assert.equal(resolveRecommendationTransition('pending', 'postpone'), 'postponed');
  assert.throws(() => resolveRecommendationTransition('completed', 'dismiss'));
});
