export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
}

export function formatVolume(kg: number): string {
  return `${kg.toLocaleString("en-IN")} kg`;
}

export function calcTotalVolume(sets: { weight: number; reps: number }[]): number {
  return sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
}
