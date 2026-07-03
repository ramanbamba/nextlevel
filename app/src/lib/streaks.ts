import { CheckIn, SessionRecord } from "@/data/types";

// Show-Up streak: consecutive calendar days with a check-in, counting back from today.
export function calcShowUpStreak(history: CheckIn[]): number {
  if (history.length === 0) return 0;

  const sorted = [...history]
    .map(c => c.date)
    .sort()
    .reverse();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let cursor = new Date(today);

  for (const dateStr of sorted) {
    const d = new Date(dateStr);
    d.setHours(0, 0, 0, 0);
    const diffDays = Math.round((cursor.getTime() - d.getTime()) / 86_400_000);

    if (diffDays > 1) break; // gap
    streak++;
    cursor = d;
  }

  return streak;
}

// Session streak: consecutive weeks (Mon–Sun, program-relative) that contain ≥ 1 training session.
// Simpler proxy: sessions logged in each of the last N calendar weeks.
export function calcSessionsThisWeek(
  history: SessionRecord[],
  programStartDate: string | null
): number {
  if (!programStartDate) return 0;

  const start = new Date(programStartDate);
  start.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Cycle day 0 = programStartDate. Week boundary every 7 days.
  const daysSinceStart = Math.floor((today.getTime() - start.getTime()) / 86_400_000);
  const weekStart = new Date(start);
  weekStart.setDate(weekStart.getDate() + Math.floor(daysSinceStart / 7) * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  return history.filter(s => {
    const d = new Date(s.date);
    return d >= weekStart && d < weekEnd && s.day !== "rest";
  }).length;
}

// Longest training streak: max consecutive program-weeks each with ≥ 2 sessions.
// Used for the "earned title" system later. Keeping the function pure for future use.
export function calcConsecutiveTrainingWeeks(
  history: SessionRecord[],
  programStartDate: string | null
): number {
  if (!programStartDate || history.length === 0) return 0;

  const start = new Date(programStartDate);
  start.setHours(0, 0, 0, 0);

  // Map each session to a program-week index (0-based)
  const weekSet = new Set<number>();
  for (const s of history) {
    if (s.day === "rest") continue;
    const d = new Date(s.date);
    d.setHours(0, 0, 0, 0);
    const diff = Math.floor((d.getTime() - start.getTime()) / 86_400_000);
    if (diff >= 0) weekSet.add(Math.floor(diff / 7));
  }

  if (weekSet.size === 0) return 0;

  const weeks = [...weekSet].sort((a, b) => a - b);
  let best = 1, current = 1;
  for (let i = 1; i < weeks.length; i++) {
    if (weeks[i] === weeks[i - 1] + 1) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}
