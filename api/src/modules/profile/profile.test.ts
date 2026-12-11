import test from 'node:test';
import assert from 'node:assert/strict';
import { JwtService } from '@nestjs/jwt';
import { hashPassword, verifyPassword } from '../../common/password';
import { canDeliverNotification, hasCompletedOnboarding, assertRecordOwnership } from './profile.rules';
import { ProfileService } from './profile.service';
import { validateRegisterDto } from './profile.validation';

test('registration validation rejects missing fields or underage user', () => {
  const invalid = validateRegisterDto({
    fullName: 'A',
    email: 'not-an-email',
    password: 'short',
    age: 10,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 3);

  const valid = validateRegisterDto({
    fullName: 'Maya Lin',
    email: 'Maya@Example.com',
    password: 'StrongPassword123',
    age: 32,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.value?.email, 'maya@example.com');
});

test('password hashing and JWT signing work seamlessly', async () => {
  const hashed = hashPassword('MySecretPass99');
  assert.equal(verifyPassword('MySecretPass99', hashed), true);
  assert.equal(verifyPassword('WrongPass', hashed), false);

  const jwt = new JwtService({ secret: 'unit-test-secret-at-least-16-chars' });
  const token = await jwt.signAsync({ userId: 'usr_123', email: 'test@bangobie.app' });
  const decoded = await jwt.verifyAsync<{ userId: string; email: string }>(token);
  assert.equal(decoded.userId, 'usr_123');
  assert.equal(decoded.email, 'test@bangobie.app');
});

test('onboarding requirement and record ownership checks', () => {
  assert.equal(hasCompletedOnboarding(null), false);
  assert.throws(() => assertRecordOwnership('usr_owner', 'usr_other'));
  assert.doesNotThrow(() => assertRecordOwnership('usr_owner', 'usr_owner'));
});

test('user-controlled notification quiet hours and category opt-out', () => {
  const prefs = {
    notificationEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
    reminderCategories: ['exercise', 'hydration'],
  };

  assert.equal(canDeliverNotification(prefs, 'exercise', '23:15').allowed, false);
  assert.equal(canDeliverNotification(prefs, 'exercise', '06:30').allowed, false);
  assert.equal(canDeliverNotification(prefs, 'sleep', '19:00').allowed, false);
  assert.equal(canDeliverNotification(prefs, 'exercise', '12:30').allowed, true);
  assert.equal(
    canDeliverNotification({ ...prefs, notificationEnabled: false }, 'exercise', '12:30').allowed,
    false
  );
});

test('notification schedule respects routine windows and quiet hours', async () => {
  const mockPrisma = {
    wellnessProfile: {
      findUnique: async () => ({
        id: 'wp_1',
        userId: 'usr_1',
        primaryGoal: 'Energy',
        activityLevel: 'moderate',
        availableEnvironments: ['home'],
        availableEquipment: ['mat'],
        physicalLimitations: [],
        dietaryPreferences: [],
        dailyCalorieTarget: 2000,
        notificationEnabled: true,
        quietHoursStart: '22:00',
        quietHoursEnd: '07:00',
        reminderCategories: ['exercise', 'sleep'],
        onboardingCompleted: true,
        updatedAt: new Date(),
      }),
    },
    dailyRoutine: {
      findUnique: async () => ({
        id: 'dr_1',
        userId: 'usr_1',
        wakeTime: '06:00',
        sleepTime: '22:30',
        workScheduleType: 'flexible',
        availableWindows: [
          { id: 'w1', label: 'Early Window', start: '06:30', end: '07:00', preferredEnvironment: 'home' },
          { id: 'w2', label: 'Midday Window', start: '12:30', end: '13:00', preferredEnvironment: 'outdoor' },
        ],
        updatedAt: new Date(),
      }),
    },
  };

  const service = new ProfileService(mockPrisma as never, new JwtService({ secret: 'test-secret-123456' }));
  const schedule = await service.getNotificationSchedule('usr_1');
  const early = schedule.find((r) => r.id === 'rem_ex_w1');
  const midday = schedule.find((r) => r.id === 'rem_ex_w2');
  const hydration = schedule.find((r) => r.id === 'rem_hydration_midday');

  assert.equal(early?.allowed, false);
  assert.equal(midday?.allowed, true);
  assert.equal(hydration?.allowed, false);
});
