import { SessionRecord } from "@/data/types";

export type MuscleGroup =
  | "Chest"
  | "Lats"
  | "Quads"
  | "Triceps"
  | "Biceps"
  | "Rear Delt"
  | "Front Delt"
  | "Side Delt"
  | "Hamstrings"
  | "Glutes"
  | "Calves";

// Each exercise contributes volume equally to all listed muscle groups.
const MUSCLE_MAP: Record<string, MuscleGroup[]> = {
  "incline-db-press":    ["Chest", "Front Delt", "Triceps"],
  "cable-fly":           ["Chest"],
  "shoulder-press-db":   ["Front Delt", "Triceps"],
  "lateral-raise":       ["Side Delt"],
  "tricep-pushdown":     ["Triceps"],
  "lat-pulldown":        ["Lats", "Biceps"],
  "seated-cable-row":    ["Lats", "Rear Delt"],
  "single-arm-db-row":   ["Lats", "Biceps"],
  "face-pull":           ["Rear Delt"],
  "bicep-curl":          ["Biceps"],
  "goblet-squat":        ["Quads", "Glutes"],
  "leg-press":           ["Quads", "Glutes"],
  "seated-leg-curl":     ["Hamstrings"],
  "romanian-deadlift":   ["Hamstrings", "Glutes"],
  "calf-raise":          ["Calves"],
};

export type MuscleLoad = { muscle: MuscleGroup; volume: number };

export function calcWeeklyMuscleVolume(
  history: SessionRecord[],
  programStartDate: string | null
): MuscleLoad[] {
  if (!programStartDate) return [];

  const start = new Date(programStartDate);
  start.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysSinceStart = Math.floor(
    (today.getTime() - start.getTime()) / 86_400_000
  );
  const weekStart = new Date(start);
  weekStart.setDate(weekStart.getDate() + Math.floor(daysSinceStart / 7) * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const totals: Partial<Record<MuscleGroup, number>> = {};

  for (const session of history) {
    const d = new Date(session.date);
    if (d < weekStart || d >= weekEnd) continue;

    for (const [exId, sets] of Object.entries(session.completedSets)) {
      const muscles = MUSCLE_MAP[exId];
      if (!muscles) continue;
      const vol = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
      const perMuscle = vol / muscles.length; // split equally
      for (const m of muscles) {
        totals[m] = (totals[m] ?? 0) + perMuscle;
      }
    }
  }

  return (Object.entries(totals) as [MuscleGroup, number][])
    .map(([muscle, volume]) => ({ muscle, volume: Math.round(volume) }))
    .sort((a, b) => b.volume - a.volume);
}

export const MUSCLE_COLOR: Record<MuscleGroup, string> = {
  Chest:      "bg-blue",
  Lats:       "bg-green",
  Quads:      "bg-orange",
  Triceps:    "bg-lime",
  Biceps:     "bg-blue",
  "Rear Delt":"bg-muted",
  "Front Delt":"bg-blue",
  "Side Delt": "bg-muted",
  Hamstrings: "bg-red",
  Glutes:     "bg-green",
  Calves:     "bg-muted",
};
