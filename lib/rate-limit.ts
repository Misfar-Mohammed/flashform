const globalForRateLimit = globalThis as unknown as {
  flashformRateMap?: Map<string, number[]>;
};

const rateMap = globalForRateLimit.flashformRateMap ?? new Map<string, number[]>();
globalForRateLimit.flashformRateMap = rateMap;

export function checkPublicRateLimit(
  key: string,
  maxRequests = 12,
  windowMs = 60_000
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateMap.get(key) ?? []).filter((ts) => ts > cutoff);

  if (timestamps.length >= maxRequests) {
    rateMap.set(key, timestamps);
    return false;
  }

  timestamps.push(now);
  rateMap.set(key, timestamps);
  return true;
}
