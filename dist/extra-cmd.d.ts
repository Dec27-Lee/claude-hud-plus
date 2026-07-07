export interface ExtraLabel {
    label: string;
}
export declare function isExtraCmdAllowed(env?: NodeJS.ProcessEnv): boolean;
/**
 * Sanitize output to prevent terminal escape injection.
 * Strips ANSI escapes, OSC sequences, control characters, and bidi controls.
 */
export declare function sanitize(input: string): string;
/**
 * Parse --extra-cmd argument from process.argv
 * Supports both: --extra-cmd "command" and --extra-cmd="command"
 */
export declare function parseExtraCmdArg(argv?: string[], env?: NodeJS.ProcessEnv): string | null;
/**
 * Execute a command and parse JSON output expecting { label: string }
 * Returns null on any error (timeout, parse failure, missing label)
 *
 * SECURITY NOTE: The cmd parameter is sourced from CLI arguments and only runs
 * after CLAUDE_HUD_ALLOW_EXTRA_CMD is explicitly enabled in the HUD process
 * environment. Treat this as arbitrary local code execution.
 */
export declare function runExtraCmd(cmd: string, timeout?: number): Promise<string | null>;
//# sourceMappingURL=extra-cmd.d.ts.map