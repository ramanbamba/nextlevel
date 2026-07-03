// ─── Lifting ──────────────────────────────────────────────────────────────────

export type WeeklyProgression = {
  weeks: string;
  sets: number;
  reps: string;
  tempo?: string;
  notes?: string;
};

export type Exercise = {
  id: string;
  name: string;
  category: "push" | "pull" | "legs" | "cardio" | "rehab";
  equipment: string;
  gripNote?: string;
  setup: string;
  execution: string;
  cues: string[];
  commonMistakes: string[];
  ramanNote?: string;
  progression: WeeklyProgression[];
};

// ─── Shared ───────────────────────────────────────────────────────────────────

export type TrainingDay = "push" | "pull" | "legs" | "cardio" | "rest";

// ─── Session / Log ────────────────────────────────────────────────────────────

export type SessionRecord = {
  id: string;
  date: string;
  day: TrainingDay;
  durationMinutes: number;
  completedSets: Record<string, { weight: number; reps: number }[]>;
  painLog: Record<string, number>;
  totalVolumeKg: number;
};

export type SkipRecord = {
  id: string;
  date: string; // YYYY-MM-DD
  day: TrainingDay;
  reason: string;
};

// ─── Rehab ────────────────────────────────────────────────────────────────────

export type RehabExercise = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  notes: string;
};

// ─── Supplements ──────────────────────────────────────────────────────────────

export type Supplement = {
  name: string;
  dose: string;
  timing: string;
  purpose: string;
  priority: "HIGH" | "MEDIUM" | "AS NEEDED";
  note?: string;
};

// ─── Rules ────────────────────────────────────────────────────────────────────

export type CoachingRule = {
  number: number;
  title: string;
  rule: string;
};

// ─── Check-In / Readiness ─────────────────────────────────────────────────────

export type CheckIn = {
  id: string;
  date: string; // YYYY-MM-DD
  sleepHours: number; // actual hours: 4–10
  energyLevel: number; // 1–5
  wristPain: number; // 0–10
  legPain: number; // 0–10
  readinessScore: number; // 0–100, computed
  timestamp: number;
};

// ─── Stretching ───────────────────────────────────────────────────────────────

export type StretchPhase = "dynamic" | "static" | "isometric" | "mobility";

export type StretchTargetArea =
  | "hip-flexor"
  | "quad"
  | "glute"
  | "piriformis"
  | "calf"
  | "ankle"
  | "thoracic"
  | "chest"
  | "lat"
  | "shoulder"
  | "neck"
  | "hip-rotator"
  | "adductor"
  | "wrist-gentle";

export type Stretch = {
  id: string;
  name: string;
  phase: StretchPhase;
  targetAreas: StretchTargetArea[];
  trainingDays: TrainingDay[];
  duration: string;
  sets?: number;
  wristSafe: boolean;
  hamstringSafe: boolean;
  position: "standing" | "seated" | "supine" | "side-lying" | "prone" | "forearm-floor";
  setup: string;
  execution: string;
  breathingCue: string;
  coachNote?: string;
  progressionNote?: string;
  constraintWarning?: string;
  // true if bilateral — timer runs twice (left + right)
  bilateral?: boolean;
};
