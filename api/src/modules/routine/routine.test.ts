import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeForLimitations, matchesEnvironmentAndEquipment } from './routine.rules';
import { validateUpsertRoutineDto } from './routine.validation';

test('daily routine validation enforces valid windows and wake/sleep times', () => {
  const bad = validateUpsertRoutineDto({
    wakeTime: '07:00',
    sleepTime: '23:00',
    workScheduleType: 'fixed_desk',
    availableWindows: [{ label: 'Bad', start: '14:00', end: '13:00', preferredEnvironment: 'home' }],
  });
  assert.equal(bad.valid, false);

  const good = validateUpsertRoutineDto({
    wakeTime: '07:00',
    sleepTime: '23:00',
    workScheduleType: 'hybrid_desk',
    availableWindows: [{ label: 'Morning', start: '07:15', end: '07:45', preferredEnvironment: 'home' }],
  });
  assert.equal(good.valid, true);
});

test('activities match environment/equipment and filter contraindications', () => {
  const profile = {
    availableEnvironments: ['home', 'outdoor'],
    availableEquipment: ['mat'],
    physicalLimitations: ['knee_pain'],
  };

  const gymActivity = {
    environment: 'gym',
    requiredEquipment: ['dumbbells'],
    contraindications: ['knee_pain'],
  };
  assert.equal(matchesEnvironmentAndEquipment(gymActivity, profile).matches, false);
  assert.equal(isSafeForLimitations(gymActivity, profile).safe, false);

  const safeHomeActivity = {
    environment: 'home',
    requiredEquipment: ['mat'],
    contraindications: [],
  };
  assert.equal(matchesEnvironmentAndEquipment(safeHomeActivity, profile).matches, true);
  assert.equal(isSafeForLimitations(safeHomeActivity, profile).safe, true);
});
