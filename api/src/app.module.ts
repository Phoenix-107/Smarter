import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiClientModule } from './modules/ai-client/ai-client.module';
import { AssistantModule } from './modules/assistant/assistant.module';
import { AuthModule } from './modules/auth/auth.module';
import { ExerciseModule } from './modules/exercise/exercise.module';
import { HealthModule } from './modules/health/health.module';
import { NutritionModule } from './modules/nutrition/nutrition.module';
import { ProfileModule } from './modules/profile/profile.module';
import { RoutineModule } from './modules/routine/routine.module';
import { WellnessModule } from './modules/wellness/wellness.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    AiClientModule,
    HealthModule,
    ProfileModule,
    RoutineModule,
    ExerciseModule,
    NutritionModule,
    WellnessModule,
    AssistantModule,
  ],
})
export class AppModule {}
