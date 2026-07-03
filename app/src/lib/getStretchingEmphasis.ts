export function getStretchingEmphasis(week: number): string {
  if (week <= 2) return "This week, stretching IS the training. Every session — full pre and post. Non-negotiable.";
  if (week <= 4) return "Stretching is your warm-up and cool-down architecture. Weights only work if the body moves well.";
  if (week <= 6) return "You're building load now. Stretching keeps the joints healthy under that load. Keep it consistent.";
  return "Final phase. Elite athletes stretch more as they train harder — not less. Maintain the routine.";
}

// Resolve a stretch by ID from both data arrays
import { DYNAMIC_STRETCHES } from "@/data/stretches/dynamicStretches";
import { STATIC_STRETCHES } from "@/data/stretches/staticStretches";
import { Stretch } from "@/data/types";

const ALL_STRETCHES: Stretch[] = [...DYNAMIC_STRETCHES, ...STATIC_STRETCHES];

export function getStretchById(id: string): Stretch | undefined {
  return ALL_STRETCHES.find((s) => s.id === id);
}

export function getStretchesByIds(ids: string[]): Stretch[] {
  return ids.map((id) => getStretchById(id)).filter(Boolean) as Stretch[];
}
