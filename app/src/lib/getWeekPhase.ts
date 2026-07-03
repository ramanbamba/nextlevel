export function getCurrentWeek(startDateStr: string | null, now: Date = new Date()): number {
  if (!startDateStr) return 1;
  
  const start = new Date(startDateStr);
  start.setHours(0, 0, 0, 0);
  
  const current = new Date(now);
  current.setHours(0, 0, 0, 0);
  
  const diffTime = current.getTime() - start.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) return 1;
  
  const week = Math.floor(diffDays / 7) + 1;
  return Math.min(Math.max(week, 1), 8);
}

export function getPhase(week: number): number {
  if (week <= 2) return 1;
  if (week <= 4) return 2;
  if (week <= 6) return 3;
  return 4;
}

export const PHASE_LABELS: Record<number, string> = {
  1: "Reactivation",
  2: "Volume",
  3: "Strength",
  4: "Peak",
};
