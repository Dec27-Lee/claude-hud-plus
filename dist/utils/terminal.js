export const UNKNOWN_TERMINAL_WIDTH = null;
function parsePositiveInteger(value) {
    const parsed = Number.parseInt(value ?? '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
function parseHudTerminalWidth() {
    return parsePositiveInteger(process.env.CLAUDE_HUD_TERMINAL_WIDTH);
}
function parseColumnsEnv() {
    return parsePositiveInteger(process.env.COLUMNS);
}
function parseStreamColumns(columns) {
    return typeof columns === 'number' && Number.isFinite(columns) && columns > 0
        ? Math.floor(columns)
        : null;
}
export function getTerminalWidth(options = {}) {
    const { preferEnv = false, fallback = null } = options;
    if (preferEnv) {
        return parseHudTerminalWidth()
            ?? parseStreamColumns(process.stdout?.columns)
            ?? parseStreamColumns(process.stderr?.columns)
            ?? parseColumnsEnv()
            ?? fallback;
    }
    return parseStreamColumns(process.stdout?.columns)
        ?? parseStreamColumns(process.stderr?.columns)
        ?? parseHudTerminalWidth()
        ?? parseColumnsEnv()
        ?? fallback;
}
// Returns a progress bar width scaled to the current terminal width.
// Wide (>=100): 10, Medium (60-99): 6, Narrow (<60): 4.
export function getAdaptiveBarWidth() {
    const cols = getTerminalWidth({ preferEnv: true });
    if (cols !== null) {
        if (cols >= 100)
            return 10;
        if (cols >= 60)
            return 6;
        return 4;
    }
    return 10;
}
//# sourceMappingURL=terminal.js.map