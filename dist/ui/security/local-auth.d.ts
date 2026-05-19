import type { IncomingMessage } from 'node:http';
export interface UiAuthState {
    token: string;
    tokenHash: string;
}
export declare function createAuthState(): UiAuthState;
export declare function hashToken(token: string): string;
export declare function getRequestToken(req: IncomingMessage, url: URL): string | null;
export declare function isAuthorized(req: IncomingMessage, url: URL, expectedToken: string): boolean;
//# sourceMappingURL=local-auth.d.ts.map