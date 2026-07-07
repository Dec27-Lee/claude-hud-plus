import * as fs from 'node:fs';
import * as path from 'node:path';
export function ensurePrivateDir(dir) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    try {
        fs.chmodSync(dir, 0o700);
    }
    catch {
        // Best-effort: some filesystems do not support POSIX modes.
    }
}
export function chmodPrivateFile(filePath) {
    try {
        fs.chmodSync(filePath, 0o600);
    }
    catch {
        // Best-effort: some filesystems do not support POSIX modes.
    }
}
export function writePrivateFile(filePath, data) {
    ensurePrivateDir(path.dirname(filePath));
    fs.writeFileSync(filePath, data, { encoding: 'utf8', mode: 0o600 });
    chmodPrivateFile(filePath);
}
//# sourceMappingURL=private-cache.js.map