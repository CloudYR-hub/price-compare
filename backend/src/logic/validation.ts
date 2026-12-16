// Small checks reused by the routes. Each one answers a single question.

export function isPositiveInteger(value: unknown): boolean {
  const asNumber = Number(value);
  return Number.isInteger(asNumber) && asNumber > 0;
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

// "something @ something . something", with no spaces anywhere.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MAX_EMAIL_LENGTH = 254;

export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_EMAIL_LENGTH &&
    EMAIL_PATTERN.test(value)
  );
}

export const MIN_PASSWORD_LENGTH = 8;
// bcrypt only looks at the first 72 bytes of a password, so anything longer
// would be silently cut off. Rejecting it is clearer than ignoring it.
export const MAX_PASSWORD_LENGTH = 72;

export function isValidPassword(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= MIN_PASSWORD_LENGTH &&
    Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_LENGTH
  );
}

export const UNITS = ['kg', 'l', 'pcs'] as const;

export type Unit = (typeof UNITS)[number];

// A whitelist, not a free-text value, because `unit` goes into an ENUM column.
export function isValidUnit(value: unknown): value is Unit {
  return typeof value === 'string' && (UNITS as readonly string[]).includes(value);
}

export const MAX_TEXT_LENGTH = 200;

export function isShortText(value: unknown): value is string {
  return isNonEmptyString(value) && value.trim().length <= MAX_TEXT_LENGTH;
}

// A real calendar date written as YYYY-MM-DD (so 2026-02-30 is rejected).
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export function isPositiveNumber(value: unknown): boolean {
  const asNumber = Number(value);
  return Number.isFinite(asNumber) && asNumber > 0;
}

export function isNonNegativeNumber(value: unknown): boolean {
  const asNumber = Number(value);
  return Number.isFinite(asNumber) && asNumber >= 0;
}
