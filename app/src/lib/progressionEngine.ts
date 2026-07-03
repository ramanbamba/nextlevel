import { SessionRecord } from "@/data/types";

// Pure functions that read session history and produce coaching suggestions.
// In v2 these can be replaced with Claude API calls — same interface, smarter output.

export type WeightSuggestion = {
  weight: number;
  reps: string;
  reason: string;
  confidence: "high" | "medium" | "low";
};

export type PainTrend = "improving" | "stable" | "worsening" | "unknown";

// Returns the last N sessions that included a given exercise
function getExerciseSessions(exerciseId: string, history: SessionRecord[], n = 4) {
  return history
    .filter((s) => s.completedSets[exerciseId]?.length > 0)
    .slice(0, n);
}

// Suggest next weight for an exercise based on recent session history
export function getWeightSuggestion(
  exerciseId: string,
  history: SessionRecord[]
): WeightSuggestion | null {
  const recent = getExerciseSessions(exerciseId, history, 3);
  if (recent.length === 0) return null;

  const lastSession = recent[0];
  const sets = lastSession.completedSets[exerciseId];
  if (!sets || sets.length === 0) return null;

  const lastWeight = sets[sets.length - 1].weight;
  const lastReps = sets.map((s) => s.reps);
  const avgReps = lastReps.reduce((a, b) => a + b, 0) / lastReps.length;

  const lastPain = lastSession.painLog[exerciseId] ?? 0;

  // Pain-gated progression
  if (lastPain > 3) {
    return {
      weight: Math.max(lastWeight - 2.5, 0),
      reps: String(Math.round(avgReps)),
      reason: "Pain was above threshold last session — reduce load.",
      confidence: "high",
    };
  }

  // If they hit target reps consistently across 2+ sessions, suggest increase
  if (recent.length >= 2 && avgReps >= 10) {
    return {
      weight: lastWeight + 2.5,
      reps: String(Math.round(avgReps)),
      reason: `Hit ${Math.round(avgReps)} avg reps last session — ready to progress.`,
      confidence: "high",
    };
  }

  // Same weight, consolidate
  return {
    weight: lastWeight,
    reps: String(Math.round(avgReps)),
    reason: "Consolidate at this weight before progressing.",
    confidence: "medium",
  };
}

// Detect whether pain is trending up or down for an exercise
export function getPainTrend(
  exerciseId: string,
  history: SessionRecord[]
): PainTrend {
  const recent = getExerciseSessions(exerciseId, history, 4);
  if (recent.length < 2) return "unknown";

  const pains = recent.map((s) => s.painLog[exerciseId] ?? 0).reverse();
  const first = pains.slice(0, Math.floor(pains.length / 2));
  const last = pains.slice(Math.floor(pains.length / 2));

  const avgFirst = first.reduce((a, b) => a + b, 0) / first.length;
  const avgLast = last.reduce((a, b) => a + b, 0) / last.length;

  if (avgLast < avgFirst - 0.5) return "improving";
  if (avgLast > avgFirst + 0.5) return "worsening";
  return "stable";
}

// Suggest whether to progress stretch duration based on history
export function getStretchProgressionNote(
  stretchId: string,
  stretchHistory: { completedIds: string[]; date: string }[]
): string | null {
  const sessionsWithStretch = stretchHistory
    .filter((s) => s.completedIds.includes(stretchId))
    .length;

  if (sessionsWithStretch >= 8) return "You've done this stretch 8+ times — you can push to the upper end of the hold duration now.";
  if (sessionsWithStretch >= 4) return "Consistent — try to deepen the stretch slightly on each exhale.";
  return null;
}

// How many consecutive training weeks have sessions been logged
export function getTrainingStreak(history: SessionRecord[]): number {
  if (history.length === 0) return 0;

  const weeks = new Set(
    history.map((s) => {
      const d = new Date(s.date);
      const startOfYear = new Date(d.getFullYear(), 0, 1);
      return Math.floor((d.getTime() - startOfYear.getTime()) / (7 * 24 * 60 * 60 * 1000));
    })
  );

  // Count consecutive weeks back from the most recent
  const sortedWeeks = Array.from(weeks).sort((a, b) => b - a);
  let streak = 1;
  for (let i = 1; i < sortedWeeks.length; i++) {
    if (sortedWeeks[i - 1] - sortedWeeks[i] === 1) streak++;
    else break;
  }
  return streak;
}
