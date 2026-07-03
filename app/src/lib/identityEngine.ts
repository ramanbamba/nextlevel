import { CheckIn, SessionRecord } from "@/data/types";
import { calcShowUpStreak } from "./streaks";
import { getBestsFromHistory } from "./prEngine";

export type IdentityTitle = {
  key: string;
  title: string;
  description: string;
};

type PhaseChapter = {
  phase: number;
  title: string;
  subtitle: string;
  body: string;
};

export const PHASE_CHAPTERS: Record<number, PhaseChapter> = {
  2: {
    phase: 2,
    title: "Phase 2: Volume",
    subtitle: "The work gets real.",
    body: "Add a set to every compound movement. The foundation is built — now load it. Four sets where you did three. +2.5kg where form allowed. This is where the adaptation begins to compound.",
  },
  3: {
    phase: 3,
    title: "Phase 3: Strength",
    subtitle: "Load the pattern.",
    body: "Heavier weights, fewer reps. The eccentric control you built in Phase 1 and the volume you absorbed in Phase 2 — that's what lets you push here safely. The tendon work is paying off.",
  },
  4: {
    phase: 4,
    title: "Phase 4: Peak",
    subtitle: "Leave a mark.",
    body: "Weeks 7–8. PR attempts are on the table. Every rep you've logged has built to this. Book Dr. Naveen for your Week 8 review now — don't wait until you're done.",
  },
};

export function getEarnedTitles(
  sessionHistory: SessionRecord[],
  checkInHistory: CheckIn[],
): IdentityTitle[] {
  const earned: IdentityTitle[] = [];

  if (sessionHistory.length >= 1) {
    earned.push({
      key: "first_session",
      title: "Day One Done",
      description: "The hardest session is always the first one back.",
    });
  }
  if (sessionHistory.length >= 3) {
    earned.push({
      key: "three_sessions",
      title: "Building Momentum",
      description: "Three sessions in. The nervous system is waking up.",
    });
  }
  if (sessionHistory.length >= 10) {
    earned.push({
      key: "ten_sessions",
      title: "In The Habit",
      description: "Ten sessions. You're not starting anymore — you're consistent.",
    });
  }
  if (sessionHistory.length >= 20) {
    earned.push({
      key: "twenty_sessions",
      title: "The Long Game",
      description: "Twenty sessions logged. This is identity-level behaviour now.",
    });
  }

  const streak = calcShowUpStreak(checkInHistory);
  if (streak >= 3) {
    earned.push({
      key: "three_streak",
      title: "On A Streak",
      description: "Three days straight. Don't break the chain.",
    });
  }
  if (streak >= 7) {
    earned.push({
      key: "seven_streak",
      title: "7-Day Machine",
      description: "Seven days. Most people quit by day three.",
    });
  }

  const bests = getBestsFromHistory(sessionHistory);
  if (Object.keys(bests).length > 0) {
    earned.push({
      key: "first_pr",
      title: "Record Breaker",
      description: "First personal record logged. The numbers don't lie.",
    });
  }

  return earned;
}

// Returns the most recently unlocked title — highest priority.
export function getLatestTitle(
  sessionHistory: SessionRecord[],
  checkInHistory: CheckIn[],
): IdentityTitle | null {
  const titles = getEarnedTitles(sessionHistory, checkInHistory);
  return titles[titles.length - 1] ?? null;
}
