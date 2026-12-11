import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthTokenPayload, AuthenticatedRequest } from './auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication required before accessing personal wellness records.');
    }
    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Authentication required before accessing personal wellness records.');
    }
    try {
      const payload = await this.jwtService.verifyAsync<AuthTokenPayload>(token);
      if (!payload?.userId || !payload?.email) {
        throw new UnauthorizedException('Invalid or expired session token. Please sign in again.');
      }
      req.auth = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired session token. Please sign in again.');
    }
  }
}
