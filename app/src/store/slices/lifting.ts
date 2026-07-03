import { StateCreator } from "zustand";
import { SessionRecord, SkipRecord, TrainingDay } from "@/data/types";
import { calcTotalVolume } from "@/lib/formatters";

export const MAX_HISTORY = 200;

interface ActiveSession {
  day: TrainingDay | null;
  startTime: number | null;
  completedSets: Record<string, { weight: number; reps: number }[]>;
  painLog: Record<string, number>;
}

export interface LiftingSlice {
  activeSession: ActiveSession;
  sessionHistory: SessionRecord[];
  skippedDays: SkipRecord[];

  startSession: (day: TrainingDay) => void;
  completeSet: (exerciseId: string, weight: number, reps: number) => void;
  logPain: (exerciseId: string, level: number) => void;
  endSession: () => void;
  skipDay: (day: TrainingDay, reason: string) => void;
  clearLiftingHistory: () => void;
}

export const createLiftingSlice: StateCreator<LiftingSlice> = (set, get) => ({
  activeSession: {
    day: null,
    startTime: null,
    completedSets: {},
    painLog: {},
  },

  sessionHistory: [],
  skippedDays: [],

  startSession: (day) =>
    set({
      activeSession: {
        day,
        startTime: Date.now(),
        completedSets: {},
        painLog: {},
      },
    }),

  completeSet: (exerciseId, weight, reps) =>
    set((state) => {
      const existing = state.activeSession.completedSets[exerciseId] ?? [];
      return {
        activeSession: {
          ...state.activeSession,
          completedSets: {
            ...state.activeSession.completedSets,
            [exerciseId]: [...existing, { weight, reps }],
          },
        },
      };
    }),

  logPain: (exerciseId, level) =>
    set((state) => ({
      activeSession: {
        ...state.activeSession,
        painLog: { ...state.activeSession.painLog, [exerciseId]: level },
      },
    })),

  endSession: () => {
    const { activeSession, sessionHistory } = get() as LiftingSlice;
    if (!activeSession.startTime || !activeSession.day) return;

    const durationMinutes = Math.round((Date.now() - activeSession.startTime) / 60000);
    const allSets = Object.values(activeSession.completedSets).flat();
    const totalVolumeKg = calcTotalVolume(allSets);

    const record: SessionRecord = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      day: activeSession.day,
      durationMinutes,
      completedSets: activeSession.completedSets,
      painLog: activeSession.painLog,
      totalVolumeKg,
    };

    const trimmed = [record, ...sessionHistory].slice(0, MAX_HISTORY);

    set({
      sessionHistory: trimmed,
      activeSession: { day: null, startTime: null, completedSets: {}, painLog: {} },
    });
  },

  skipDay: (day, reason) =>
    set((state) => {
      const today = new Date().toISOString().slice(0, 10);
      const record: SkipRecord = {
        id: crypto.randomUUID(),
        date: today,
        day,
        reason: reason.trim() || "No reason given",
      };
      // One skip per day — replace if already exists
      const without = (state as LiftingSlice).skippedDays.filter(s => s.date !== today);
      return { skippedDays: [...without, record] };
    }),

  clearLiftingHistory: () =>
    set({
      sessionHistory: [],
      skippedDays: [],
      activeSession: { day: null, startTime: null, completedSets: {}, painLog: {} },
    }),
});
