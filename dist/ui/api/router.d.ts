import type { IncomingMessage, ServerResponse } from 'node:http';
export interface RouterOptions {
    token: string;
}
export declare function handleApi(req: IncomingMessage, res: ServerResponse, url: URL, options: RouterOptions): Promise<boolean>;
//# sourceMappingURL=router.d.ts.map