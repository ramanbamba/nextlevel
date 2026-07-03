import { StateCreator } from "zustand";

// Stub for v1 — the progression engine reads sessionHistory directly via pure functions.
// This slice will hold user-acknowledged suggestions and manual overrides in future versions.

export interface LearningSlice {
  // User-dismissed suggestions (so we don't re-show them)
  dismissedSuggestions: string[]; // e.g. "incline-db-press-week-3-increase"

  dismissSuggestion: (id: string) => void;
}

export const createLearningSlice: StateCreator<LearningSlice> = (set) => ({
  dismissedSuggestions: [],

  dismissSuggestion: (id) =>
    set((state) => ({
      dismissedSuggestions: [...state.dismissedSuggestions, id],
    })),
});
