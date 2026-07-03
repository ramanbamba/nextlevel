import { TrainingDay } from "@/data/types";

// Day 0 = push, Day 1 = pull, Day 2 = rest, Day 3 = legs, Day 4 = cardio, Day 5/6 = rest
const CYCLE_MAP: Record<number, TrainingDay> = {
  0: "push",
  1: "pull",
  2: "rest",
  3: "legs",
  4: "cardio",
  5: "rest",
  6: "rest",
};

export function getProgramDay(startDateStr: string | null, date: Date = new Date()): TrainingDay {
  if (!startDateStr) return "rest";
  
  const start = new Date(startDateStr);
  start.setHours(0, 0, 0, 0);
  
  const current = new Date(date);
  current.setHours(0, 0, 0, 0);
  
  const diffTime = current.getTime() - start.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) return "rest";
  
  const cycleDay = diffDays % 7;
  return CYCLE_MAP[cycleDay];
}
