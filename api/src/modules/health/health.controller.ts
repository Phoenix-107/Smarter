import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AiClientService } from '../ai-client/ai-client.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiClient: AiClientService
  ) {}

  @Get()
  async check() {
    let database: 'connected' | 'disconnected' = 'connected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'disconnected';
    }

    const aiService = await this.aiClient.getHealthStatus();

    return {
      status: database === 'connected' ? 'ok' : 'degraded',
      service: 'bango-bie-api',
      database,
      aiService,
    };
  }
}
