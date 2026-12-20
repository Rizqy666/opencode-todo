export function parseModelValue(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const hash = trimmed.indexOf("#");
  const base = hash > 0 ? trimmed.slice(0, hash) : trimmed;
  const variant = hash > 0 ? trimmed.slice(hash + 1).trim() : "";
  const slash = base.indexOf("/");
  if (slash <= 0 || slash === base.length - 1) return null;
  return {
    providerId: base.slice(0, slash),
    modelId: base.slice(slash + 1),
    variant: variant || undefined,
  };
}

export function isFallbackError(message: string): boolean {
  const lower = message.toLowerCase();
  return [
    "http error",
    "429",
    "rate limit",
    "rate-limit",
    "quota",
    "allowance",
    "too many requests",
    "overloaded",
    "timeout",
    "timed out",
    "502",
    "503",
    "504",
  ].some((needle) => lower.includes(needle));
}

export function fallbackCandidates(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}
