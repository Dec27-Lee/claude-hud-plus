const SECRET_KEY_PATTERN = /(token|api[_-]?key|authorization|auth|secret|password)/i;
const SECRET_VALUE_PATTERN = /(sk-[a-z0-9_-]{12,}|[a-z0-9_\-.]{24,}\.[a-z0-9_\-.]{12,}\.[a-z0-9_\-.]{12,})/gi;

export function redactValue(key: string, value: unknown): unknown {
  if (SECRET_KEY_PATTERN.test(key)) {
    return '[redacted]';
  }
  if (typeof value === 'string') {
    return value.replace(SECRET_VALUE_PATTERN, '[redacted]');
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => redactValue(String(index), item));
  }
  if (value && typeof value === 'object') {
    return redactObject(value as Record<string, unknown>);
  }
  return value;
}

export function redactObject<T extends Record<string, unknown>>(input: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    result[key] = redactValue(key, value);
  }
  return result;
}

export function redactText(text: string): string {
  return text
    .replace(/(authorization\s*[:=]\s*)([^\s,}]+)/gi, '$1[redacted]')
    .replace(/((?:api[_-]?key|token|secret|password)\s*[:=]\s*)([^\s,}]+)/gi, '$1[redacted]')
    .replace(SECRET_VALUE_PATTERN, '[redacted]');
}
