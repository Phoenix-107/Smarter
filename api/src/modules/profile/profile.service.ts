import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User, WellnessProfile } from '@prisma/client';
import { DEMO_USER_ID } from '../../prisma/seed-data';
import { hashPassword, verifyPassword } from '../../common/password';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  LoginUserDto,
  RegisterUserDto,
  ScheduledReminderDto,
  UpdateNotificationSettingsDto,
  UpdateWellnessProfileDto,
  UserPublicDto,
  WellnessProfileDto,
} from './profile.dto';
import { assertRecordOwnership, canDeliverNotification } from './profile.rules';

function mapUser(row: User): UserPublicDto {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    age: row.age,
    isDemo: row.isDemo,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapProfile(row: WellnessProfile): WellnessProfileDto {
  return {
    id: row.id,
    userId: row.userId,
    primaryGoal: row.primaryGoal,
    activityLevel: row.activityLevel as WellnessProfileDto['activityLevel'],
    availableEnvironments: row.availableEnvironments,
    availableEquipment: row.availableEquipment,
    physicalLimitations: row.physicalLimitations,
    dietaryPreferences: row.dietaryPreferences,
    dailyCalorieTarget: row.dailyCalorieTarget,
    notificationEnabled: row.notificationEnabled,
    quietHoursStart: row.quietHoursStart,
    quietHoursEnd: row.quietHoursEnd,
    reminderCategories: row.reminderCategories,
    onboardingCompleted: row.onboardingCompleted,
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService
  ) {}

  private signAuthToken(user: UserPublicDto): Promise<string> {
    return this.jwtService.signAsync({ userId: user.id, email: user.email });
  }

  async register(dto: RegisterUserDto): Promise<{ token: string; user: UserPublicDto; profile: WellnessProfileDto | null }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const userId = `usr_${crypto.randomUUID().slice(0, 12)}`;
    const created = await this.prisma.user.create({
      data: {
        id: userId,
        email: dto.email,
        passwordHash: hashPassword(dto.password),
        fullName: dto.fullName,
        age: dto.age,
        isDemo: false,
      },
    });

    const user = mapUser(created);
    const token = await this.signAuthToken(user);
    return { token, user, profile: null };
  }

  async login(dto: LoginUserDto): Promise<{ token: string; user: UserPublicDto; profile: WellnessProfileDto | null }> {
    const row = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!row || !verifyPassword(dto.password, row.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    const user = mapUser(row);
    const profile = await this.getProfile(user.id);
    const token = await this.signAuthToken(user);
    return { token, user, profile };
  }

  async loginDemo(): Promise<{ token: string; user: UserPublicDto; profile: WellnessProfileDto | null }> {
    const row = await this.prisma.user.findUnique({ where: { id: DEMO_USER_ID } });
    if (!row) {
      throw new NotFoundException('Demo wellness profile is unavailable.');
    }
    const user = mapUser(row);
    const profile = await this.getProfile(user.id);
    const token = await this.signAuthToken(user);
    return { token, user, profile };
  }

  async getUserById(userId: string): Promise<UserPublicDto> {
    const row = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!row) {
      throw new NotFoundException('User not found.');
    }
    return mapUser(row);
  }

  async getProfile(userId: string): Promise<WellnessProfileDto | null> {
    const row = await this.prisma.wellnessProfile.findUnique({ where: { userId } });
    if (!row) return null;
    assertRecordOwnership(row.userId, userId);
    return mapProfile(row);
  }

  async upsertProfile(userId: string, dto: UpdateWellnessProfileDto): Promise<WellnessProfileDto> {
    const existing = await this.prisma.wellnessProfile.findUnique({
      where: { userId },
      select: { id: true, userId: true },
    });
    if (existing) {
      assertRecordOwnership(existing.userId, userId);
    }

    const saved = await this.prisma.wellnessProfile.upsert({
      where: { userId },
      update: {
        primaryGoal: dto.primaryGoal,
        activityLevel: dto.activityLevel,
        availableEnvironments: dto.availableEnvironments,
        availableEquipment: dto.availableEquipment,
        physicalLimitations: dto.physicalLimitations,
        dietaryPreferences: dto.dietaryPreferences,
        dailyCalorieTarget: dto.dailyCalorieTarget,
        notificationEnabled: dto.notificationEnabled,
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
        reminderCategories: dto.reminderCategories,
        onboardingCompleted: true,
      },
      create: {
        id: `wp_${crypto.randomUUID().slice(0, 12)}`,
        userId,
        primaryGoal: dto.primaryGoal,
        activityLevel: dto.activityLevel,
        availableEnvironments: dto.availableEnvironments,
        availableEquipment: dto.availableEquipment,
        physicalLimitations: dto.physicalLimitations,
        dietaryPreferences: dto.dietaryPreferences,
        dailyCalorieTarget: dto.dailyCalorieTarget,
        notificationEnabled: dto.notificationEnabled,
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
        reminderCategories: dto.reminderCategories,
        onboardingCompleted: true,
      },
    });

    return mapProfile(saved);
  }

  async updateNotifications(userId: string, dto: UpdateNotificationSettingsDto): Promise<WellnessProfileDto> {
    const existing = await this.getProfile(userId);
    if (!existing) {
      throw new BadRequestException('Complete wellness onboarding before updating notification settings.');
    }

    const updated = await this.prisma.wellnessProfile.update({
      where: { userId },
      data: {
        notificationEnabled: dto.notificationEnabled,
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
        reminderCategories: dto.reminderCategories,
      },
    });

    return mapProfile(updated);
  }

  async getNotificationSchedule(userId: string): Promise<ScheduledReminderDto[]> {
    const profile = await this.getProfile(userId);
    if (!profile) return [];

    const routine = await this.prisma.dailyRoutine.findUnique({ where: { userId } });
    const windows = Array.isArray(routine?.availableWindows)
      ? (routine.availableWindows as Array<{ id: string; label: string; start: string }>)
      : [];

    const schedule: ScheduledReminderDto[] = [];
    for (const win of windows) {
      const check = canDeliverNotification(profile, 'exercise', win.start);
      schedule.push({
        id: `rem_ex_${win.id}`,
        category: 'exercise',
        title: `Time for ${win.label}`,
        body: 'Open Bango Bie to see the activity picked for this window.',
        timeHHMM: win.start,
        allowed: check.allowed,
        reason: check.reason,
      });
    }

    if (routine?.sleepTime) {
      const [h, m] = routine.sleepTime.split(':').map(Number);
      const windDownMin = (h * 60 + m - 45 + 1440) % 1440;
      const windDownHHMM = `${String(Math.floor(windDownMin / 60)).padStart(2, '0')}:${String(windDownMin % 60).padStart(2, '0')}`;
      const check = canDeliverNotification(profile, 'sleep', windDownHHMM);
      schedule.push({
        id: 'rem_sleep_winddown',
        category: 'sleep',
        title: 'Evening Wind-Down',
        body: 'Start dimming screens and winding down before bedtime.',
        timeHHMM: windDownHHMM,
        allowed: check.allowed,
        reason: check.reason,
      });
    }

    const hydrationCheck = canDeliverNotification(profile, 'hydration', '14:00');
    schedule.push({
      id: 'rem_hydration_midday',
      category: 'hydration',
      title: 'Hydration Check-In',
      body: 'Take a quick water break to stay steady through the afternoon.',
      timeHHMM: '14:00',
      allowed: hydrationCheck.allowed,
      reason: hydrationCheck.reason,
    });

    return schedule;
  }
}
