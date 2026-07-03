import { TrainingDay } from "@/data/types";

export type StretchSequences = Record<TrainingDay, { pre: string[]; post: string[] }>;

export const STRETCH_SEQUENCES: StretchSequences = {
  push: {
    pre: [
      "dyn-wrist-mobility-gentle",
      "dyn-arm-circle",
      "dyn-thoracic-rotation",
      "dyn-band-pullapart",
      "dyn-shoulder-pendulum",
    ],
    post: [
      "stat-chest-wall",
      "stat-tricep-overhead",
      "stat-cross-body-shoulder",
      "stat-thoracic-extension-bench",
      "stat-neck-lateral-flexion",
    ],
  },
  pull: {
    pre: [
      "dyn-scap-retraction",
      "dyn-chest-opener-clasped",
      "dyn-thoracic-rotation",
      "dyn-hip-circle",
      "dyn-cat-cow-forearm",
      "dyn-wrist-mobility-gentle",
    ],
    post: [
      "stat-lat-stretch-seated",
      "stat-child-forearm",
      "stat-bicep-wall",
      "stat-cross-body-shoulder",
      "stat-neck-lateral-flexion",
    ],
  },
  legs: {
    pre: [
      "dyn-hip-circle",
      "dyn-ankle-circles",
      "dyn-lateral-lunge",
      "dyn-glute-bridge-march",
      "dyn-hip-flexor-pulse",
      "dyn-quad-walk",
      "dyn-hip-hinge-practice",
    ],
    post: [
      "stat-pigeon-supine",
      "stat-hip-flexor-kneeling",
      "stat-quad-side-lying",
      "stat-glute-90-90",
      "stat-adductor-butterfly",
      "stat-calf-wall",
    ],
  },
  cardio: {
    pre: [
      "dyn-hip-circle",
      "dyn-ankle-circles",
      "dyn-quad-walk",
      "dyn-hip-flexor-pulse",
      "dyn-eccentric-calf",
    ],
    post: [
      "stat-calf-wall",
      "stat-hip-flexor-kneeling",
      "stat-quad-side-lying",
      "stat-pigeon-supine",
    ],
  },
  rest: {
    pre: [],
    post: [
      "dyn-hip-circle",
      "dyn-cat-cow-forearm",
      "dyn-thoracic-rotation",
      "dyn-hip-flexor-pulse",
      "stat-pigeon-supine",
      "stat-hip-flexor-kneeling",
      "stat-glute-90-90",
      "stat-adductor-butterfly",
      "stat-thoracic-extension-bench",
      "stat-child-forearm",
      "stat-doorway-lat-hang",
    ],
  },
};

// Lookup a stretch by id from either dynamic or static arrays
export function getSequenceIds(day: TrainingDay, type: "pre" | "post"): string[] {
  return STRETCH_SEQUENCES[day][type];
}

// Estimated duration in minutes for a sequence
export function estimateSequenceDuration(ids: string[]): number {
  // ~2 min per stretch on average
  return Math.round(ids.length * 2);
}
