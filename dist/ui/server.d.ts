import * as http from 'node:http';
export interface UiServerOptions {
    host?: string;
    port?: number;
    staticDir?: string;
    token?: string;
    writeState?: boolean;
}
export interface UiServerHandle {
    server: http.Server;
    host: string;
    port: number;
    token: string;
    url: string;
    statePath: string;
}
export declare function getUiStatePath(): string;
export declare function startUiServer(options?: UiServerOptions): Promise<UiServerHandle>;
//# sourceMappingURL=server.d.ts.map