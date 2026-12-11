import { Module } from '@nestjs/common';
import { ExerciseModule } from '../exercise/exercise.module';
import { NutritionModule } from '../nutrition/nutrition.module';
import { ProfileModule } from '../profile/profile.module';
import { WellnessController } from './wellness.controller';
import { WellnessService } from './wellness.service';

@Module({
  imports: [ProfileModule, ExerciseModule, NutritionModule],
  controllers: [WellnessController],
  providers: [WellnessService],
  exports: [WellnessService],
})
export class WellnessModule {}
