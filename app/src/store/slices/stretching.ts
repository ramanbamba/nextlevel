import { StateCreator } from "zustand";
import { TrainingDay } from "@/data/types";

export const MAX_STRETCH_HISTORY = 200;

export type StretchSessionType = "pre" | "post" | "standalone";

export interface StretchHistoryRecord {
  id: string;
  date: string;
  type: StretchSessionType;
  trainingDay: TrainingDay;
  completedIds: string[];
  totalCount: number;
  durationSeconds: number;
}

interface ActiveStretchSession {
  type: StretchSessionType | null;
  trainingDay: TrainingDay | null;
  currentStretchIndex: number;
  completedIds: string[];
  startTime: number | null;
}

export interface StretchingSlice {
  activeStretchSession: ActiveStretchSession;
  stretchHistory: StretchHistoryRecord[];

  // Tracks which stretches were done today (date-keyed), resets daily
  stretchDoneToday: Record<string, string>; // "pre" | "post" | "standalone" → ISO date

  startStretchSession: (type: StretchSessionType, day: TrainingDay) => void;
  completeStretch: (stretchId: string) => void;
  endStretchSession: () => void;
  resetStretchSessionIfNeeded: () => void;
}

export const createStretchingSlice: StateCreator<StretchingSlice> = (set, get) => ({
  activeStretchSession: {
    type: null,
    trainingDay: null,
    currentStretchIndex: 0,
    completedIds: [],
    startTime: null,
  },

  stretchHistory: [],
  stretchDoneToday: {},

  startStretchSession: (type, day) =>
    set({
      activeStretchSession: {
        type,
        trainingDay: day,
        currentStretchIndex: 0,
        completedIds: [],
        startTime: Date.now(),
      },
    }),

  completeStretch: (stretchId) =>
    set((state) => {
      const already = state.activeStretchSession.completedIds.includes(stretchId);
      if (already) return state;
      return {
        activeStretchSession: {
          ...state.activeStretchSession,
          completedIds: [...state.activeStretchSession.completedIds, stretchId],
          currentStretchIndex: state.activeStretchSession.currentStretchIndex + 1,
        },
      };
    }),

  endStretchSession: () => {
    const { activeStretchSession, stretchHistory } = get() as StretchingSlice;
    const { type, trainingDay, completedIds, startTime } = activeStretchSession;
    if (!type || !trainingDay || !startTime) return;

    const durationSeconds = Math.round((Date.now() - startTime) / 1000);
    const today = new Date().toISOString().slice(0, 10);

    const record: StretchHistoryRecord = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      type,
      trainingDay,
      completedIds,
      totalCount: completedIds.length,
      durationSeconds,
    };

    const trimmed = [record, ...stretchHistory].slice(0, MAX_STRETCH_HISTORY);

    set({
      stretchHistory: trimmed,
      stretchDoneToday: {
        ...(get() as StretchingSlice).stretchDoneToday,
        [type]: today,
      },
      activeStretchSession: {
        type: null,
        trainingDay: null,
        currentStretchIndex: 0,
        completedIds: [],
        startTime: null,
      },
    });
  },

  resetStretchSessionIfNeeded: () => {
    const today = new Date().toISOString().slice(0, 10);
    const { stretchDoneToday } = get() as StretchingSlice;
    // Prune any entries from previous days
    const cleaned = Object.fromEntries(
      Object.entries(stretchDoneToday).filter(([, date]) => date === today)
    );
    set({ stretchDoneToday: cleaned });
  },
});
