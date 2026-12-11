import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthTokenPayload, AuthenticatedRequest } from './auth.types';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthTokenPayload => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return req.auth!;
  }
);
