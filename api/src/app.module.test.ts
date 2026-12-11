import 'reflect-metadata';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Test } from '@nestjs/testing';
import { AppModule } from './app.module';
import { AssistantController } from './modules/assistant/assistant.controller';
import { ExerciseController } from './modules/exercise/exercise.controller';
import { HealthController } from './modules/health/health.controller';
import { NutritionController } from './modules/nutrition/nutrition.controller';
import { ProfileController } from './modules/profile/profile.controller';
import { RoutineController } from './modules/routine/routine.controller';
import { WellnessController } from './modules/wellness/wellness.controller';
import { PrismaService } from './prisma/prisma.service';

test('AppModule compiles and wires all NestJS controllers and services cleanly', async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue({
      $connect: async () => undefined,
      $disconnect: async () => undefined,
      $queryRaw: async () => [{ '?column?': 1 }],
    })
    .compile();

  assert.ok(moduleRef.get(HealthController));
  assert.ok(moduleRef.get(ProfileController));
  assert.ok(moduleRef.get(RoutineController));
  assert.ok(moduleRef.get(ExerciseController));
  assert.ok(moduleRef.get(NutritionController));
  assert.ok(moduleRef.get(WellnessController));
  assert.ok(moduleRef.get(AssistantController));

  await moduleRef.close();
});
