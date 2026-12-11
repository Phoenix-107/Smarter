import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHabitInsights, buildNonDiagnosticVitalNote, NON_DIAGNOSTIC_NOTICE } from './wellness.rules';
import { validateSleepDto, validateVitalRecordDto } from './wellness.validation';

test('measurement record validation rejects implausible vitals and sleep durations', () => {
  const badBp = validateVitalRecordDto({ systolicBp: 120, diastolicBp: 130 });
  assert.equal(badBp.valid, false);

  const badHr = validateVitalRecordDto({ heartRate: 400 });
  assert.equal(badHr.valid, false);

  const badSleep = validateSleepDto({ durationHours: 30, qualityRating: 3, bedtime: '23:00', wakeTime: '07:00' });
  assert.equal(badSleep.valid, false);

  const goodVital = validateVitalRecordDto({ systolicBp: 118, diastolicBp: 76, heartRate: 64 });
  assert.equal(goodVital.valid, true);
});

test('vital educational note and habit insights never claim a medical diagnosis', () => {
  const note = buildNonDiagnosticVitalNote(148, 94, 72);
  assert.match(note, /not a diagnosis/i);
  assert.doesNotMatch(note, /you have hypertension/i);
  assert.match(NON_DIAGNOSTIC_NOTICE, /does not diagnose/i);

  const insights = buildHabitInsights({
    sleepLogs: [
      { id: 's1', userId: 'u1', durationHours: 6.1, qualityRating: 3, bedtime: '00:00', wakeTime: '06:05', notes: null, loggedAt: new Date().toISOString() },
    ],
    moodLogs: [],
    activityLogs: [],
    meals: [],
    latestVitals: null,
  });
  assert.ok(insights.some((i) => i.includes('6.1 hrs')));
});
