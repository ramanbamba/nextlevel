import { StateCreator } from "zustand";

export interface ProgramSlice {
  currentWeek: number;
  programStartDate: string | null;
  hasOnboarded: boolean;
  sundayLetterDismissedDate: string | null;
  whyAnchor: string | null;
  dismissedPhaseCard: number | null; // phase number (2, 3, 4) whose intro card was dismissed

  onboardUser: (startDate: string) => void;
  setWeek: (week: number) => void;
  dismissSundayLetter: () => void;
  setWhyAnchor: (why: string) => void;
  dismissPhaseCard: (phase: number) => void;
  restartProgram: (newStartDate: string) => void;
}

export const createProgramSlice: StateCreator<ProgramSlice> = (set) => ({
  currentWeek: 1,
  programStartDate: null,
  hasOnboarded: false,
  sundayLetterDismissedDate: null,
  whyAnchor: null,
  dismissedPhaseCard: null,

  onboardUser: (startDate) => set({ programStartDate: startDate, hasOnboarded: true }),
  setWeek: (week) => set({ currentWeek: week }),
  dismissSundayLetter: () =>
    set({ sundayLetterDismissedDate: new Date().toISOString().slice(0, 10) }),
  setWhyAnchor: (why) => set({ whyAnchor: why.trim() || null }),
  dismissPhaseCard: (phase) => set({ dismissedPhaseCard: phase }),
  restartProgram: (newStartDate) =>
    set({
      programStartDate: newStartDate,
      dismissedPhaseCard: null,
      sundayLetterDismissedDate: null,
      // hasOnboarded stays true, whyAnchor stays — they keep their identity
    }),
});
