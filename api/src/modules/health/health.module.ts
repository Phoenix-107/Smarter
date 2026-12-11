import { Module } from '@nestjs/common';
import { AiClientModule } from '../ai-client/ai-client.module';
import { HealthController } from './health.controller';

@Module({
  imports: [AiClientModule],
  controllers: [HealthController],
})
export class HealthModule {}
