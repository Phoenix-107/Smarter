import type { Request } from 'express';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthTokenPayload;
}
