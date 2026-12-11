import { Module } from '@nestjs/common';
import { AiClientModule } from '../ai-client/ai-client.module';
import { ProfileModule } from '../profile/profile.module';
import { RoutineModule } from '../routine/routine.module';
import { ExerciseController } from './exercise.controller';
import { ExerciseService } from './exercise.service';

@Module({
  imports: [ProfileModule, RoutineModule, AiClientModule],
  controllers: [ExerciseController],
  providers: [ExerciseService],
  exports: [ExerciseService],
})
export class ExerciseModule {}
