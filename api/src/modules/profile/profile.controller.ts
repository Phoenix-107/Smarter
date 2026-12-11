import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { AuthTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProfileService } from './profile.service';
import {
  validateLoginDto,
  validateNotificationSettingsDto,
  validateRegisterDto,
  validateWellnessProfileDto,
} from './profile.validation';

@Controller()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Post('auth/register')
  async register(@Body() body: unknown) {
    const check = validateRegisterDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    return this.profileService.register(check.value);
  }

  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: unknown) {
    const check = validateLoginDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    return this.profileService.login(check.value);
  }

  @Post('auth/demo')
  @HttpCode(HttpStatus.OK)
  async loginDemo() {
    return this.profileService.loginDemo();
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@CurrentUser() auth: AuthTokenPayload) {
    const [user, profile] = await Promise.all([
      this.profileService.getUserById(auth.userId),
      this.profileService.getProfile(auth.userId),
    ]);
    return { user, profile };
  }

  @UseGuards(JwtAuthGuard)
  @Put('profile/wellness')
  async upsertProfile(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateWellnessProfileDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const profile = await this.profileService.upsertProfile(auth.userId, check.value);
    return { profile };
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile/notifications')
  async updateNotifications(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateNotificationSettingsDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const profile = await this.profileService.updateNotifications(auth.userId, check.value);
    return { profile };
  }

  @UseGuards(JwtAuthGuard)
  @Get('notifications/schedule')
  async getNotificationSchedule(@CurrentUser() auth: AuthTokenPayload) {
    const reminders = await this.profileService.getNotificationSchedule(auth.userId);
    return { reminders };
  }
}
