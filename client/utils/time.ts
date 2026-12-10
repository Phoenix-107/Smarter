export const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isHHMM(value: string): boolean {
  return HHMM_RE.test(value.trim());
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Local calendar day key (YYYY-MM-DD) on the device. Step 2 will move this to the user's stored timezone. */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isSameLocalDay(iso: string, date: Date = new Date()): boolean {
  return localDateKey(new Date(iso)) === localDateKey(date);
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDayTime(iso: string): string {
  return new Date(iso).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
}

export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Mirrors the server rule: true when HH:MM falls inside quiet hours (handles overnight ranges). */
export function isWithinQuietHours(hhmm: string, quietStart: string, quietEnd: string): boolean {
  const now = toMinutes(hhmm);
  const start = toMinutes(quietStart);
  const end = toMinutes(quietEnd);
  return start <= end ? now >= start && now < end : now >= start || now < end;
}
