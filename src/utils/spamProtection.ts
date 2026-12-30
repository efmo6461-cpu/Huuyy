export type FormKey = 'order' | 'contact' | 'newsletter';

export const COOLDOWN_MS = 30_000;

/**
 * Visually hidden wrapper for honeypot fields (keeps the input off-screen
 * without using display:none or type="hidden", so automated bots still fill it).
 */
export const HONEYPOT_WRAPPER_CLASS =
  'pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0';

const STORAGE_PREFIX = 'tamayuz_cooldown_';
const memoryFallback = new Map<FormKey, number>();

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const PHONE_REGEX = /^[+\d][\d\s\-()]{5,24}$/;

function readLastSubmission(key: FormKey): number {
  const mem = memoryFallback.get(key) ?? 0;
  if (typeof window === 'undefined') return mem;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > mem ? parsed : mem;
  } catch {
    return mem;
  }
}

export function getCooldownRemainingSeconds(key: FormKey, now = Date.now()): number {
  const last = readLastSubmission(key);
  if (!last) return 0;
  const elapsed = now - last;
  if (elapsed < 0) return Math.ceil(COOLDOWN_MS / 1000);
  if (elapsed >= COOLDOWN_MS) return 0;
  return Math.ceil((COOLDOWN_MS - elapsed) / 1000);
}

export function recordFormSubmission(key: FormKey, now = Date.now()): void {
  memoryFallback.set(key, now);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, String(now));
  } catch {
    // Fallback Map already recorded the timestamp.
  }
}

export function sanitizeText(value: string, maxLen: number): string {
  return value
    // Remove ASCII control characters except tab/newline
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Collapse horizontal whitespace
    .replace(/[ \t\f\v]+/g, ' ')
    // Collapse 3+ consecutive line breaks into 2
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeSingleLine(value: string, maxLen: number): string {
  return sanitizeText(value, maxLen * 2)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  const clean = sanitizeSingleLine(email, 160);
  return clean.length >= 5 && clean.length <= 160 && EMAIL_REGEX.test(clean);
}

export function isValidPhone(phone: string): boolean {
  const clean = sanitizeSingleLine(phone, 30);
  if (!PHONE_REGEX.test(clean)) return false;
  const digits = clean.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isReasonableText(value: string, minLen: number, maxLen: number): boolean {
  const clean = value.trim();
  return clean.length >= minLen && clean.length <= maxLen;
}

export function getCooldownMessage(seconds: number, lang: 'ar' | 'en'): string {
  return lang === 'ar'
    ? `يرجى الانتظار ${seconds} ثانية قبل إعادة إرسال النموذج.`
    : `Please wait ${seconds} seconds before submitting again.`;
}

export function generateDisplayOrderNumber(): string {
  const bytes = new Uint8Array(4);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    const fallback = Date.now();
    bytes[0] = (fallback >>> 24) & 0xff;
    bytes[1] = (fallback >>> 16) & 0xff;
    bytes[2] = (fallback >>> 8) & 0xff;
    bytes[3] = fallback & 0xff;
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `TMZ-${hex}`;
}
