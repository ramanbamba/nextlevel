import { StateCreator } from "zustand";

export interface RehabSlice {
  rehabCompletedDate: string | null;
  rehabChecked: Record<string, boolean>;

  checkRehab: (id: string) => void;
  resetRehabIfNewDay: () => void;
}

export const createRehabSlice: StateCreator<RehabSlice> = (set, get) => ({
  rehabCompletedDate: null,
  rehabChecked: {},

  checkRehab: (id) =>
    set((state) => {
      const today = new Date().toISOString().slice(0, 10);
      return {
        rehabChecked: { ...state.rehabChecked, [id]: true },
        rehabCompletedDate: today,
      };
    }),

  resetRehabIfNewDay: () => {
    const today = new Date().toISOString().slice(0, 10);
    const { rehabCompletedDate } = get() as RehabSlice;
    if (rehabCompletedDate !== today) {
      set({ rehabChecked: {}, rehabCompletedDate: null });
    }
  },
});
