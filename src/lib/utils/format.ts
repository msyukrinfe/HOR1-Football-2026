export function formatKickoffTime(iso: string | null | undefined): string {
  if (!iso) return 'ไม่ระบุเวลา';
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('th-TH', {
      timeZone: 'Asia/Bangkok',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return iso;
  }
}

export function formatThaiDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('th-TH', {
      timeZone: 'Asia/Bangkok',
      day: 'numeric',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return iso;
  }
}

export function formatBangkokClock(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('th-TH', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function getCountdownToEvent(targetIso: string, nowMs: number = Date.now()) {
  const targetMs = new Date(targetIso).getTime();
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { started: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { started: false, days, hours, minutes, seconds };
}

export function getElapsedMinutes(actualStartedAt: string | null | undefined, nowMs: number = Date.now()): number | null {
  if (!actualStartedAt) return null;
  const startMs = new Date(actualStartedAt).getTime();
  if (Number.isNaN(startMs) || nowMs < startMs) return null;
  return Math.floor((nowMs - startMs) / 60000);
}
