/**
 * Sanitize user- or transcript-provided text before rendering in a terminal.
 * Strips ANSI/OSC escapes, C0/C1 controls, and bidi controls while preserving
 * ordinary printable text.
 */
const CSI_PATTERN = /\x1B\[[0-?]*[ -/]*[@-~]/g;
const OSC_PATTERN = /\x1B\][^\x07\x1B]*(?:\x07|\x1B\\)/g;
const ESC_PATTERN = /\x1B[@-Z\\-_]/g;
const CONTROL_PATTERN = new RegExp('[\\u0000-\\u001F\\u007F-\\u009F]', 'g');
const BIDI_PATTERN = new RegExp('[\\u061C\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069\\u206A-\\u206F]', 'g');
export function sanitizeDisplayText(input) {
    return input
        .replace(CSI_PATTERN, '')
        .replace(OSC_PATTERN, '')
        .replace(ESC_PATTERN, '')
        .replace(CONTROL_PATTERN, '')
        .replace(BIDI_PATTERN, '');
}
//# sourceMappingURL=sanitize.js.map