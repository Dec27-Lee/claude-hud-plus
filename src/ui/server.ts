import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import * as http from 'node:http';
import { fileURLToPath } from 'node:url';
import { getHudPluginDir } from '../claude-config-dir.js';
import { createAuthState, hashToken } from './security/local-auth.js';
import { atomicWriteFile, ensureParentDir } from './security/safe-write.js';
import { handleApi } from './api/router.js';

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

export function getUiStatePath(): string {
  return path.join(getHudPluginDir(os.homedir()), 'ui-server.json');
}

function defaultStaticDir(): string {
  return path.join(path.dirname(fileURLToPath(import.meta.url)), 'web');
}

function contentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.js') return 'text/javascript; charset=utf-8';
  if (ext === '.css') return 'text/css; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.png') return 'image/png';
  return 'application/octet-stream';
}

function safeStaticPath(root: string, pathname: string): string | null {
  const decoded = decodeURIComponent(pathname);
  const relativePath = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const resolved = path.resolve(root, relativePath);
  const rootResolved = path.resolve(root);
  if (resolved !== rootResolved && !resolved.startsWith(rootResolved + path.sep)) {
    return null;
  }
  if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
    return resolved;
  }
  const indexPath = path.join(rootResolved, 'index.html');
  return fs.existsSync(indexPath) ? indexPath : null;
}

function writeState(handle: Omit<UiServerHandle, 'server'>): void {
  const state = {
    pid: process.pid,
    host: handle.host,
    port: handle.port,
    url: handle.url,
    tokenHash: hashToken(handle.token),
    startedAt: new Date().toISOString(),
  };
  ensureParentDir(handle.statePath);
  atomicWriteFile(handle.statePath, `${JSON.stringify(state, null, 2)}\n`);
}

function listen(server: http.Server, host: string, port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const onError = (error: NodeJS.ErrnoException) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      const address = server.address();
      resolve(typeof address === 'object' && address ? address.port : port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

export async function startUiServer(options: UiServerOptions = {}): Promise<UiServerHandle> {
  const host = options.host ?? '127.0.0.1';
  const staticDir = options.staticDir ?? defaultStaticDir();
  const auth = options.token ? { token: options.token, tokenHash: '' } : createAuthState();
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${host}`);
    if (await handleApi(req, res, url, { token: auth.token })) {
      return;
    }

    const filePath = safeStaticPath(staticDir, url.pathname);
    if (!filePath) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('UI bundle not found. Run npm run build first.');
      return;
    }

    res.writeHead(200, { 'content-type': contentType(filePath), 'cache-control': 'no-store' });
    fs.createReadStream(filePath).pipe(res);
  });

  const startPort = options.port ?? 17321;
  let selectedPort = startPort;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      selectedPort = await listen(server, host, startPort + attempt);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EADDRINUSE' || attempt === 19) {
        throw error;
      }
    }
  }

  const statePath = getUiStatePath();
  const url = `http://${host}:${selectedPort}/?token=${encodeURIComponent(auth.token)}`;
  const handle: UiServerHandle = { server, host, port: selectedPort, token: auth.token, url, statePath };
  if (options.writeState !== false) {
    writeState(handle);
  }
  return handle;
}
