import { Module } from '@nestjs/common';
import { AiClientModule } from '../ai-client/ai-client.module';
import { ExerciseModule } from '../exercise/exercise.module';
import { ProfileModule } from '../profile/profile.module';
import { RoutineModule } from '../routine/routine.module';
import { WellnessModule } from '../wellness/wellness.module';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';

@Module({
  imports: [ProfileModule, RoutineModule, ExerciseModule, WellnessModule, AiClientModule],
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
