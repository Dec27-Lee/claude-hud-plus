import * as crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';

export interface UiAuthState {
  token: string;
  tokenHash: string;
}

export function createAuthState(): UiAuthState {
  const token = crypto.randomBytes(24).toString('base64url');
  return {
    token,
    tokenHash: hashToken(token),
  };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getRequestToken(req: IncomingMessage, url: URL): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim();
  }
  return url.searchParams.get('token');
}

export function isAuthorized(req: IncomingMessage, url: URL, expectedToken: string): boolean {
  const token = getRequestToken(req, url);
  if (!token) {
    return false;
  }
  const left = Buffer.from(hashToken(token));
  const right = Buffer.from(hashToken(expectedToken));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
