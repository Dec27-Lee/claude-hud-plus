#!/usr/bin/env node
import { startUiServer } from './server.js';
function readArg(name) {
    const prefix = `--${name}=`;
    const arg = process.argv.find(value => value.startsWith(prefix));
    return arg?.slice(prefix.length);
}
const portArg = readArg('port');
const hostArg = readArg('host');
const handle = await startUiServer({
    host: hostArg || '127.0.0.1',
    port: portArg ? Number(portArg) : undefined,
});
console.log(`Claude HUD Plus UI: ${handle.url}`);
console.log(`State file: ${handle.statePath}`);
console.log('Press Ctrl+C to stop.');
process.on('SIGINT', () => {
    handle.server.close(() => process.exit(0));
});
process.on('SIGTERM', () => {
    handle.server.close(() => process.exit(0));
});
//# sourceMappingURL=server-entry.js.map