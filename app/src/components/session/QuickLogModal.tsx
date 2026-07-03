"use client";

// Quick-Log overlay — designed for mid-superset use.
// Three steps: pick exercise → set weight → set reps → done.
// Large tap targets, minimal chrome, fast to dismiss.

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, ChevronLeft } from "lucide-react";
import { Exercise } from "@/data/types";
import { haptics } from "@/lib/haptics";
import { cn } from "@/lib/utils";

type Step = "pick" | "weight" | "reps";

interface Props {
  exercises: Exercise[];
  completedSets: Record<string, { weight: number; reps: number }[]>;
  targetSets: Record<string, number>;
  onLog: (exId: string, weight: number, reps: number) => void;
  onClose: () => void;
}

function BigStepper({
  value,
  onChange,
  step,
  unit,
  min = 0,
}: {
  value: number;
  onChange: (v: number) => void;
  step: number;
  unit: string;
  min?: number;
}) {
  function adjust(delta: number) {
    const next = Math.max(min, value + delta);
    onChange(next);
    haptics.light();
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <button
        onClick={() => adjust(step)}
        className="w-20 h-20 rounded-full bg-surface2 border border-border flex items-center justify-center text-[32px] font-bold text-text active:scale-95 active:bg-surface transition-all"
      >
        +
      </button>

      <div className="text-center">
        <span className="font-syne font-extrabold text-[72px] text-lime leading-none tabular-nums">
          {value % 1 === 0 ? value : value.toFixed(1)}
        </span>
        <p className="text-muted text-[16px] font-medium mt-1">{unit}</p>
      </div>

      <button
        onClick={() => adjust(-step)}
        className="w-20 h-20 rounded-full bg-surface2 border border-border flex items-center justify-center text-[32px] font-bold text-text active:scale-95 active:bg-surface transition-all"
      >
        −
      </button>
    </div>
  );
}

export default function QuickLogModal({ exercises, completedSets, targetSets, onLog, onClose }: Props) {
  const [step, setStep]             = useState<Step>("pick");
  const [selectedEx, setSelectedEx] = useState<Exercise | null>(null);
  const [weight, setWeight]         = useState(20);
  const [reps, setReps]             = useState(10);

  function pickExercise(ex: Exercise) {
    setSelectedEx(ex);
    haptics.light();
    // Pre-fill weight from completed sets if available
    const existing = completedSets[ex.id];
    if (existing && existing.length > 0) {
      setWeight(existing[existing.length - 1].weight);
      setReps(existing[existing.length - 1].reps);
    }
    setStep("weight");
  }

  function confirmWeight() {
    haptics.light();
    setStep("reps");
  }

  function confirmLog() {
    if (!selectedEx) return;
    onLog(selectedEx.id, weight, reps);
    haptics.success();
    // Reset to pick for next quick-log
    setStep("pick");
    setSelectedEx(null);
    onClose();
  }

  const variants = {
    enter:  { opacity: 0, x: 30 },
    center: { opacity: 1, x: 0 },
    exit:   { opacity: 0, x: -30 },
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-bg/85 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <motion.div
        className="relative w-full max-w-[430px] bg-surface rounded-t-[32px] border border-border border-b-0 overflow-hidden"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3">
          {step !== "pick" ? (
            <button
              onClick={() => setStep(step === "reps" ? "weight" : "pick")}
              className="p-2 rounded-full bg-surface2 text-muted active:scale-95 transition-transform"
            >
              <ChevronLeft size={18} />
            </button>
          ) : (
            <div className="w-9" />
          )}
          <p className="font-syne font-bold text-[16px] text-text">
            {step === "pick" ? "Quick Log" : step === "weight" ? selectedEx?.name : "Reps"}
          </p>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-surface2 text-muted active:scale-95 transition-transform"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 pb-10 min-h-[360px]">
          <AnimatePresence mode="wait">
            {/* ── Pick exercise ──────────────────────────────── */}
            {step === "pick" && (
              <motion.div
                key="pick"
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.18 }}
                className="space-y-2 pt-2"
              >
                {exercises.map(ex => {
                  const done   = (completedSets[ex.id] ?? []).length;
                  const target = targetSets[ex.id] ?? 0;
                  const done100 = done >= target;

                  return (
                    <button
                      key={ex.id}
                      onClick={() => pickExercise(ex)}
                      className={cn(
                        "w-full flex items-center justify-between rounded-2xl px-5 py-4 border text-left active:scale-[0.98] transition-transform",
                        done100
                          ? "bg-surface/40 border-green/20 opacity-60"
                          : "bg-surface2 border-border"
                      )}
                    >
                      <span className={cn("font-semibold text-[15px]", done100 ? "text-muted" : "text-text")}>
                        {ex.name}
                      </span>
                      <span className={cn("font-syne font-bold text-[13px]", done100 ? "text-green" : "text-lime")}>
                        {done}/{target}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}

            {/* ── Weight ──────────────────────────────────────── */}
            {step === "weight" && (
              <motion.div
                key="weight"
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.18 }}
                className="flex flex-col items-center gap-8 pt-6"
              >
                <BigStepper value={weight} onChange={setWeight} step={2.5} unit="kg" min={0} />
                <button
                  onClick={confirmWeight}
                  className="w-full rounded-2xl bg-surface2 border border-border py-4 font-bold text-[16px] text-text active:scale-95 transition-transform"
                >
                  Set weight →
                </button>
              </motion.div>
            )}

            {/* ── Reps ────────────────────────────────────────── */}
            {step === "reps" && (
              <motion.div
                key="reps"
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.18 }}
                className="flex flex-col items-center gap-8 pt-6"
              >
                <BigStepper value={reps} onChange={setReps} step={1} unit="reps" min={1} />
                <button
                  onClick={confirmLog}
                  className="w-full rounded-2xl bg-lime text-bg py-4 font-bold text-[16px] flex items-center justify-center gap-2 active:scale-95 transition-transform"
                >
                  <Check strokeWidth={3} size={18} />
                  Log {weight}kg × {reps}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
