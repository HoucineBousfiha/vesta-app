const UNITS: { limit: number; divisor: number; label: string }[] = [
  { limit: 60, divisor: 1, label: 's' },
  { limit: 60 * 60, divisor: 60, label: 'm' },
  { limit: 60 * 60 * 24, divisor: 60 * 60, label: 'h' },
  { limit: 60 * 60 * 24 * 7, divisor: 60 * 60 * 24, label: 'd' },
  { limit: 60 * 60 * 24 * 30, divisor: 60 * 60 * 24 * 7, label: 'w' },
];

// Short relative timestamps ("2h ago", "just now") for feed/comment rows —
// deliberately terse rather than a full "x hours ago" sentence, matching the
// dummy copy this replaced (e.g. Home's old hardcoded "2h ago").
export function timeAgo(isoDate: string): string {
  const seconds = Math.max(0, (Date.now() - new Date(isoDate).getTime()) / 1000);
  if (seconds < 30) return 'just now';

  for (const unit of UNITS) {
    if (seconds < unit.limit) {
      return `${Math.floor(seconds / unit.divisor)}${unit.label} ago`;
    }
  }

  const date = new Date(isoDate);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
