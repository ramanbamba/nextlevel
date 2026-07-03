// Pure functions — no side effects, no imports from store.
// Weights: sleep 30 pts, energy 35 pts, wrist 17.5 pts, leg 17.5 pts = 100 max.

type ReadinessInput = {
  sleepHours: number;
  energyLevel: number; // 1–5
  wristPain: number;   // 0–10
  legPain: number;     // 0–10
};

function sleepPts(hours: number): number {
  if (hours <= 4) return 5;
  if (hours <= 5) return 12;
  if (hours <= 6) return 20;
  if (hours <= 7) return 26;
  return 30;
}

export function calcReadiness({ sleepHours, energyLevel, wristPain, legPain }: ReadinessInput): number {
  const sleep  = sleepPts(sleepHours);
  const energy = (energyLevel / 5) * 35;
  const wrist  = ((10 - wristPain) / 10) * 17.5;
  const leg    = ((10 - legPain)   / 10) * 17.5;
  return Math.round(sleep + energy + wrist + leg);
}

export function readinessLabel(score: number): { label: string; color: string; ring: string } {
  if (score < 40) return { label: "Low",      color: "text-red",    ring: "border-red/40" };
  if (score < 60) return { label: "Moderate", color: "text-orange", ring: "border-orange/40" };
  if (score < 80) return { label: "Solid",    color: "text-blue",   ring: "border-blue/40" };
  return              { label: "Primed",   color: "text-lime",   ring: "border-lime/40" };
}

export function coachMessage(score: number, wristPain: number, legPain: number): string {
  let base: string;
  if (score < 40) {
    base = "Recovery mode today. Reduce load by 20% and focus on movement quality over numbers.";
  } else if (score < 60) {
    base = "Moderate readiness. Aim for 80% intensity and log how you feel mid-session.";
  } else if (score < 80) {
    base = "Solid readiness. You're ready to train. Keep the ego out of your working sets.";
  } else {
    base = "High readiness. This is a day to push. Track everything — PRs are built on days like this.";
  }

  const flags: string[] = [];
  if (wristPain > 5) flags.push("Wrist is elevated — straps on everything, neutral grip only.");
  if (legPain   > 5) flags.push("Left leg is flaring — 4 s eccentric on curls, skip RDL if pain persists.");

  return flags.length > 0 ? `${base} ${flags.join(" ")}` : base;
}
