import { BadRequestException, Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import type { AuthTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AssistantService } from './assistant.service';
import { validateSendChatMessageDto } from './assistant.validation';

@UseGuards(JwtAuthGuard)
@Controller()
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Get('knowledge-sources')
  async listKnowledgeSources() {
    const sources = await this.assistantService.listKnowledgeSources();
    return { sources };
  }

  @Get('assistant/sessions')
  async listSessions(@CurrentUser() auth: AuthTokenPayload) {
    const sessions = await this.assistantService.listSessions(auth.userId);
    return { sessions };
  }

  @Get('assistant/sessions/:id/messages')
  async getMessages(@CurrentUser() auth: AuthTokenPayload, @Param('id') id: string) {
    const messages = await this.assistantService.getMessages(auth.userId, id);
    return { messages };
  }

  @Post('assistant/chat')
  @HttpCode(HttpStatus.OK)
  async sendMessage(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateSendChatMessageDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    return this.assistantService.sendMessage(auth.userId, check.value);
  }
}
