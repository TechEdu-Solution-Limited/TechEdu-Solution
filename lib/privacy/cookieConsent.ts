// Versioned, browser-local consent record; never infer permission from a legacy value.
export const CONSENT_STORAGE_KEY = "techedu.cookie-consent";
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;

export interface CookiePreferences {
  externalMedia: boolean;
}

export interface ConsentRecord extends CookiePreferences {
  version: number;
  decidedAt: number;
}

export function createConsentRecord(preferences: CookiePreferences, now = Date.now()): ConsentRecord {
  return {
    version: CONSENT_VERSION,
    externalMedia: preferences.externalMedia === true,
    decidedAt: now,
  };
}

export function isCurrentConsent(record: unknown, now = Date.now()): record is ConsentRecord {
  if (!record || typeof record !== "object") return false;
  const value = record as Partial<ConsentRecord>;
  return (
    value.version === CONSENT_VERSION &&
    typeof value.externalMedia === "boolean" &&
    typeof value.decidedAt === "number" &&
    Number.isSafeInteger(value.decidedAt) &&
    value.decidedAt > 0 &&
    value.decidedAt <= now &&
    now - value.decidedAt < CONSENT_MAX_AGE_MS
  );
}

export function parseConsent(raw: string | null, now = Date.now()): ConsentRecord | null {
  if (!raw) return null;
  try {
    const record: unknown = JSON.parse(raw);
    return isCurrentConsent(record, now) ? record : null;
  } catch {
    return null;
  }
}

// The iframe URL must not even be produced before a valid affirmative choice.
export function youtubeEmbedUrl(record: ConsentRecord | null, videoId: string, now = Date.now()): string | null {
  if (!isCurrentConsent(record, now) || !record.externalMedia) return null;
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}
