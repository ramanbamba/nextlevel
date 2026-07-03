import { StateCreator } from "zustand";
import { CheckIn } from "@/data/types";
import { calcReadiness } from "@/lib/readinessScore";

export const MAX_CHECKINS = 90; // ~3 months of daily check-ins

export interface CheckInSlice {
  checkInHistory: CheckIn[];
  submitCheckIn: (data: {
    sleepHours: number;
    energyLevel: number;
    wristPain: number;
    legPain: number;
  }) => void;
  getTodayCheckIn: () => CheckIn | null;
  clearCheckIns: () => void;
}

export const createCheckInSlice: StateCreator<CheckInSlice> = (set, get) => ({
  checkInHistory: [],

  submitCheckIn: ({ sleepHours, energyLevel, wristPain, legPain }) => {
    const today = new Date().toISOString().slice(0, 10);
    const rest  = get().checkInHistory.filter(c => c.date !== today);

    const record: CheckIn = {
      id: crypto.randomUUID(),
      date: today,
      sleepHours,
      energyLevel,
      wristPain,
      legPain,
      readinessScore: calcReadiness({ sleepHours, energyLevel, wristPain, legPain }),
      timestamp: Date.now(),
    };

    set({ checkInHistory: [record, ...rest].slice(0, MAX_CHECKINS) });
  },

  getTodayCheckIn: () => {
    const today = new Date().toISOString().slice(0, 10);
    return get().checkInHistory.find(c => c.date === today) ?? null;
  },

  clearCheckIns: () => set({ checkInHistory: [] }),
});
