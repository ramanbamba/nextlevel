import { SessionRecord } from "@/data/types";

// Epley formula — industry standard estimated 1RM
export function calcE1RM(weight: number, reps: number): number {
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

export type PersonalBest = {
  weight: number;
  reps: number;
  e1RM: number;
};

// Derive personal bests from the full session history (historical + current).
// Runs in-component via useMemo — fast enough for ≤200 sessions.
export function getBestsFromHistory(
  history: SessionRecord[]
): Record<string, PersonalBest> {
  const bests: Record<string, PersonalBest> = {};

  for (const session of history) {
    for (const [exId, sets] of Object.entries(session.completedSets)) {
      for (const set of sets) {
        const e1rm = calcE1RM(set.weight, set.reps);
        const cur = bests[exId];

        if (!cur) {
          bests[exId] = { weight: set.weight, reps: set.reps, e1RM: e1rm };
        } else {
          if (set.weight > cur.weight) {
            bests[exId].weight = set.weight;
            bests[exId].reps   = set.reps;
          }
          if (e1rm > cur.e1RM) {
            bests[exId].e1RM = e1rm;
          }
        }
      }
    }
  }

  return bests;
}

export type PRType = "weight" | "e1rm" | null;

export function checkPR(
  exId: string,
  weight: number,
  reps: number,
  bests: Record<string, PersonalBest>
): PRType {
  const e1rm = calcE1RM(weight, reps);
  const cur  = bests[exId];
  if (!cur) return "weight"; // first ever set for this exercise = PR by definition
  if (weight > cur.weight) return "weight";
  if (e1rm   > cur.e1RM)  return "e1rm";
  return null;
}

// ─── Rest duration ────────────────────────────────────────────────────────────
// Compound lifts get more rest as phase progresses.

const COMPOUNDS = new Set([
  "incline-db-press", "shoulder-press-db",
  "lat-pulldown", "seated-cable-row", "single-arm-db-row",
  "goblet-squat", "leg-press", "seated-leg-curl", "romanian-deadlift",
]);

export function getRestDuration(exId: string, week: number): number {
  const compound = COMPOUNDS.has(exId);
  if (week <= 2) return compound ? 90  : 60;
  if (week <= 4) return compound ? 120 : 75;
  if (week <= 6) return compound ? 150 : 90;
  return              compound ? 180 : 120;
}
