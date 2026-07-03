"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { createProgramSlice, ProgramSlice } from "./slices/program";
import { createLiftingSlice, LiftingSlice } from "./slices/lifting";
import { createRehabSlice, RehabSlice } from "./slices/rehab";
import { createStretchingSlice, StretchingSlice } from "./slices/stretching";
import { createLearningSlice, LearningSlice } from "./slices/learning";
import { createCheckInSlice, CheckInSlice } from "./slices/checkin";

// The full store type — composed from all module slices.
// Adding a new module = create a slice file + add it here.
export type AppStore = ProgramSlice &
  LiftingSlice &
  RehabSlice &
  StretchingSlice &
  LearningSlice &
  CheckInSlice;

export const useAppStore = create<AppStore>()(
  persist(
    (...args) => ({
      ...createProgramSlice(...args),
      ...createLiftingSlice(...args),
      ...createRehabSlice(...args),
      ...createStretchingSlice(...args),
      ...createLearningSlice(...args),
      ...createCheckInSlice(...args),
    }),
    {
      name: "gym-companion-store",
    }
  )
);
