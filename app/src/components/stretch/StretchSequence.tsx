"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Stretch } from "@/data/types";
import { useAppStore } from "@/store/useAppStore";
import { StretchSessionType } from "@/store/slices/stretching";
import { TrainingDay } from "@/data/types";
import StretchCard from "./StretchCard";
import StretchTimer from "./StretchTimer";
import StretchComplete from "./StretchComplete";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { getStretchingEmphasis } from "@/lib/getStretchingEmphasis";
import { estimateSequenceDuration } from "@/data/stretches/sequences";
import { getCurrentWeek } from "@/lib/getWeekPhase";

interface Props {
  stretches: Stretch[];
  sessionType: StretchSessionType;
  trainingDay: TrainingDay;
}

export default function StretchSequence({ stretches, sessionType, trainingDay }: Props) {
  const router = useRouter();
  const { activeStretchSession, startStretchSession, completeStretch, endStretchSession, programStartDate } = useAppStore();
  const week = getCurrentWeek(programStartDate);

  const [activeTimerIndex, setActiveTimerIndex] = useState<number | null>(null);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);

  const completedIds = activeStretchSession.completedIds;
  const completedCount = completedIds.length;
  const totalCount = stretches.length;
  const estimatedMins = estimateSequenceDuration(stretches.map((s) => s.id));

  function handleStart() {
    startStretchSession(sessionType, trainingDay);
    setSessionStarted(true);
  }

  function handleTimerComplete(stretchId: string) {
    completeStretch(stretchId);
    setActiveTimerIndex(null);
  }

  function handleFinish() {
    endStretchSession();
    setSessionDone(true);
  }

  if (sessionDone) {
    return <StretchComplete sessionType={sessionType} count={completedCount} total={totalCount} />;
  }

  if (!sessionStarted) {
    return (
      <div className="p-5 space-y-6 pb-24">
        <div>
          <p className="text-muted text-[12px] uppercase tracking-widest mb-1">
            {sessionType === "pre" ? "Pre-Workout" : sessionType === "post" ? "Post-Workout" : "Rest Day"} · {trainingDay} day
          </p>
          <h1 className="font-syne text-[28px] font-extrabold leading-tight">
            {sessionType === "pre" ? "Warm-Up" : sessionType === "post" ? "Cool-Down" : "Full Mobility"}
          </h1>
          <p className="text-muted text-[13px] mt-1">{totalCount} stretches · ~{estimatedMins} min</p>
        </div>

        <div className="rounded-2xl p-4 bg-surface border border-lime/20">
          <p className="text-lime text-[12px] font-bold uppercase tracking-wider mb-1">Coach</p>
          <p className="text-text text-[13px] leading-relaxed">{getStretchingEmphasis(week)}</p>
        </div>

        <div className="space-y-2">
          {stretches.map((s) => (
            <StretchCard key={s.id} stretch={s} />
          ))}
        </div>

        <button
          onClick={handleStart}
          className="w-full rounded-2xl font-bold min-h-[56px] text-[16px] sticky bottom-6"
          style={{ background: "var(--lime)", color: "#0c0c0b" }}
        >
          Begin Session →
        </button>
      </div>
    );
  }

  return (
    <div className="p-5 space-y-4 pb-24">
      {/* Header with progress */}
      <div className="sticky top-0 bg-bg/90 backdrop-blur-xl py-3 -mx-5 px-5 z-40">
        <div className="flex justify-between items-center mb-2">
          <div>
            <p className="text-lime text-[11px] font-bold uppercase tracking-widest">
              {sessionType === "pre" ? "Warm-Up" : sessionType === "post" ? "Cool-Down" : "Mobility"}
            </p>
            <p className="text-text font-syne font-bold text-[18px]">
              {completedCount}/{totalCount} complete
            </p>
          </div>
          <button
            onClick={handleFinish}
            className="rounded-xl px-4 py-2 text-[12px] font-semibold"
            style={{ background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--muted)" }}
          >
            End Early
          </button>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-surface2 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-lime rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${(completedCount / totalCount) * 100}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      </div>

      {/* Timer modal */}
      <AnimatePresence>
        {activeTimerIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-bg/95 backdrop-blur-md flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-[390px] rounded-3xl p-6 bg-surface border border-border space-y-4"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-lime text-[11px] font-bold uppercase tracking-widest mb-0.5">Hold</p>
                  <h2 className="font-syne text-[20px] font-bold leading-tight">
                    {stretches[activeTimerIndex].name}
                  </h2>
                </div>
                <button onClick={() => setActiveTimerIndex(null)}>
                  <X size={20} className="text-muted" />
                </button>
              </div>
              <StretchTimer
                stretch={stretches[activeTimerIndex]}
                onComplete={() => handleTimerComplete(stretches[activeTimerIndex].id)}
                onSkip={() => setActiveTimerIndex(null)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stretch list */}
      <div className="space-y-3">
        {stretches.map((stretch, i) => {
          const isComplete = completedIds.includes(stretch.id);
          const isNext = !isComplete && stretches.slice(0, i).every((s) => completedIds.includes(s.id));

          return (
            <StretchCard
              key={stretch.id}
              stretch={stretch}
              isActive={isNext}
              isComplete={isComplete}
              onStart={isNext ? () => setActiveTimerIndex(i) : undefined}
            />
          );
        })}
      </div>

      {/* Finish when all done */}
      {completedCount === totalCount && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={handleFinish}
          className="w-full rounded-2xl font-bold min-h-[56px] text-[16px]"
          style={{ background: "var(--green)", color: "#0c0c0b" }}
        >
          Complete Session ✓
        </motion.button>
      )}
    </div>
  );
}
