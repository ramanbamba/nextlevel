"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Moon, Zap, Hand, Activity } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { readinessLabel, coachMessage } from "@/lib/readinessScore";
import { cn } from "@/lib/utils";
import { haptics } from "@/lib/haptics";

// ─── Step definitions ─────────────────────────────────────────────────────────

type Step = "sleep" | "energy" | "wrist" | "leg" | "result";

const SLEEP_OPTIONS = [
  { label: "4 h", value: 4 },
  { label: "5 h", value: 5 },
  { label: "6 h", value: 6 },
  { label: "7 h", value: 7 },
  { label: "8 h+", value: 8.5 },
];

const ENERGY_OPTIONS = [
  { label: "Exhausted", emoji: "🪫", value: 1 },
  { label: "Low",       emoji: "😑", value: 2 },
  { label: "Okay",      emoji: "😐", value: 3 },
  { label: "Good",      emoji: "💪", value: 4 },
  { label: "Charged",   emoji: "⚡", value: 5 },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function StepHeader({ icon, title, sub }: { icon: React.ReactNode; title: string; sub?: string }) {
  return (
    <div className="mb-8">
      <div className="mb-4 text-lime">{icon}</div>
      <h2 className="font-syne text-[28px] font-extrabold text-text leading-tight mb-2">{title}</h2>
      {sub && <p className="text-muted text-[14px]">{sub}</p>}
    </div>
  );
}

function PainSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const color =
    value === 0 ? "text-green" :
    value <= 3  ? "text-lime" :
    value <= 6  ? "text-orange" : "text-red";

  const label =
    value === 0 ? "No pain" :
    value <= 2  ? "Barely noticeable" :
    value <= 4  ? "Mild" :
    value <= 6  ? "Moderate" :
    value <= 8  ? "High" : "Severe";

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-end">
        <span className={cn("font-syne text-[48px] font-extrabold leading-none", color)}>{value}</span>
        <span className={cn("font-semibold text-[16px] mb-2", color)}>{label}</span>
      </div>
      <input
        type="range"
        min={0}
        max={10}
        step={1}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer
          bg-surface2
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:w-6
          [&::-webkit-slider-thumb]:h-6
          [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-lime
          [&::-webkit-slider-thumb]:border-2
          [&::-webkit-slider-thumb]:border-bg
          [&::-webkit-slider-thumb]:shadow-lg"
      />
      <div className="flex justify-between text-muted text-[11px] font-medium">
        <span>0 — None</span>
        <span>10 — Max</span>
      </div>
    </div>
  );
}

// ─── Progress dots ─────────────────────────────────────────────────────────────

const STEPS: Step[] = ["sleep", "energy", "wrist", "leg"];
function ProgressDots({ current }: { current: Step }) {
  const idx = STEPS.indexOf(current as never);
  return (
    <div className="flex gap-2 mb-8">
      {STEPS.map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-1 flex-1 rounded-full transition-all duration-300",
            i <= idx ? "bg-lime" : "bg-surface2"
          )}
        />
      ))}
    </div>
  );
}

// ─── Main modal ───────────────────────────────────────────────────────────────

interface CheckInModalProps {
  onClose: () => void;
}

export default function CheckInModal({ onClose }: CheckInModalProps) {
  const [step, setStep]       = useState<Step>("sleep");
  const [sleep, setSleep]     = useState<number | null>(null);
  const [energy, setEnergy]   = useState<number | null>(null);
  const [wrist, setWrist]     = useState(0);
  const [leg, setLeg]         = useState(0);
  const [direction, setDir]   = useState(1); // +1 = forward, -1 = back

  const { submitCheckIn, getTodayCheckIn } = useAppStore();
  const result = step === "result" ? getTodayCheckIn() : null;

  function advance(nextStep: Step) {
    setDir(1);
    setStep(nextStep);
    haptics.light();
  }

  function handleSleepSelect(v: number) {
    setSleep(v);
    setTimeout(() => advance("energy"), 120);
  }

  function handleEnergySelect(v: number) {
    setEnergy(v);
    setTimeout(() => advance("wrist"), 120);
  }

  function handleSubmit() {
    if (sleep === null || energy === null) return;
    submitCheckIn({ sleepHours: sleep, energyLevel: energy, wristPain: wrist, legPain: leg });
    haptics.success();
    setDir(1);
    setStep("result");
  }

  const variants = {
    enter:  (d: number) => ({ opacity: 0, x: d * 30 }),
    center: { opacity: 1, x: 0 },
    exit:   (d: number) => ({ opacity: 0, x: d * -30 }),
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-bg/80 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <motion.div
        className="relative w-full max-w-[430px] bg-surface rounded-t-[32px] border border-border border-b-0 p-6 pb-10 overflow-hidden"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        {/* Close */}
        {step !== "result" && (
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-surface2 text-muted active:scale-95 transition-transform"
          >
            <X size={16} />
          </button>
        )}

        <AnimatePresence mode="wait" custom={direction}>
          {/* ── Sleep ─────────────────────────────────────────────────── */}
          {step === "sleep" && (
            <motion.div
              key="sleep"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2 }}
            >
              <ProgressDots current="sleep" />
              <StepHeader
                icon={<Moon size={28} />}
                title="How'd you sleep?"
                sub="Honest answer — this drives your session intensity cap."
              />
              <div className="grid grid-cols-5 gap-2">
                {SLEEP_OPTIONS.map(o => (
                  <button
                    key={o.value}
                    onClick={() => handleSleepSelect(o.value)}
                    className={cn(
                      "rounded-2xl py-5 flex flex-col items-center gap-1 border transition-all active:scale-95",
                      sleep === o.value
                        ? "bg-lime/10 border-lime text-lime"
                        : "bg-surface2 border-border text-muted hover:border-muted/50"
                    )}
                  >
                    <span className="font-syne font-bold text-[15px]">{o.label}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Energy ────────────────────────────────────────────────── */}
          {step === "energy" && (
            <motion.div
              key="energy"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2 }}
            >
              <ProgressDots current="energy" />
              <StepHeader
                icon={<Zap size={28} />}
                title="Energy right now?"
                sub="How you feel before you even touch a weight."
              />
              <div className="space-y-2">
                {ENERGY_OPTIONS.map(o => (
                  <button
                    key={o.value}
                    onClick={() => handleEnergySelect(o.value)}
                    className={cn(
                      "w-full flex items-center gap-4 rounded-2xl px-5 py-4 border transition-all active:scale-95",
                      energy === o.value
                        ? "bg-lime/10 border-lime text-lime"
                        : "bg-surface2 border-border text-text hover:border-muted/50"
                    )}
                  >
                    <span className="text-[22px]">{o.emoji}</span>
                    <span className="font-semibold text-[15px]">{o.label}</span>
                    <span className="ml-auto font-syne font-bold text-[13px] text-muted">{o.value}/5</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Wrist ─────────────────────────────────────────────────── */}
          {step === "wrist" && (
            <motion.div
              key="wrist"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2 }}
            >
              <ProgressDots current="wrist" />
              <StepHeader
                icon={<Hand size={28} />}
                title="Right wrist today?"
                sub="0 = zero pain. Ganglion wrist injury status check."
              />
              <PainSlider value={wrist} onChange={setWrist} />
              {wrist > 5 && (
                <div className="mt-5 rounded-2xl bg-orange/10 border border-orange/30 px-4 py-3">
                  <p className="text-orange text-[13px] font-semibold leading-relaxed">
                    Elevated wrist — straps on everything today, no exceptions.
                  </p>
                </div>
              )}
              <button
                onClick={() => advance("leg")}
                className="mt-8 w-full rounded-2xl bg-surface2 border border-border py-4 font-bold text-[15px] text-text active:scale-95 transition-transform"
              >
                Next →
              </button>
            </motion.div>
          )}

          {/* ── Leg ───────────────────────────────────────────────────── */}
          {step === "leg" && (
            <motion.div
              key="leg"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2 }}
            >
              <ProgressDots current="leg" />
              <StepHeader
                icon={<Activity size={28} />}
                title="Left hamstring / knee?"
                sub="Distal hamstring insertion — that outer knee-back spot."
              />
              <PainSlider value={leg} onChange={setLeg} />
              {leg > 5 && (
                <div className="mt-5 rounded-2xl bg-orange/10 border border-orange/30 px-4 py-3">
                  <p className="text-orange text-[13px] font-semibold leading-relaxed">
                    Leg is flaring — 4 s eccentric only on curls. Skip RDL if it persists.
                  </p>
                </div>
              )}
              <button
                onClick={handleSubmit}
                className="mt-8 w-full rounded-2xl bg-lime text-bg py-4 font-bold text-[15px] active:scale-95 transition-transform"
              >
                Show my readiness
              </button>
            </motion.div>
          )}

          {/* ── Result ────────────────────────────────────────────────── */}
          {step === "result" && result && (() => {
            const rl = readinessLabel(result.readinessScore);
            const msg = coachMessage(result.readinessScore, result.wristPain, result.legPain);
            return (
              <motion.div
                key="result"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.25 }}
                className="text-center"
              >
                <p className="text-muted text-[12px] font-bold uppercase tracking-widest mb-6">
                  Readiness Score
                </p>
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", damping: 14, stiffness: 200, delay: 0.05 }}
                  className={cn(
                    "mx-auto w-[140px] h-[140px] rounded-full border-4 flex flex-col items-center justify-center mb-4",
                    rl.ring
                  )}
                >
                  <span className={cn("font-syne text-[52px] font-extrabold leading-none", rl.color)}>
                    {result.readinessScore}
                  </span>
                </motion.div>
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className={cn("font-syne font-extrabold text-[22px] mb-1", rl.color)}
                >
                  {rl.label}
                </motion.p>
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-muted text-[13px] leading-relaxed max-w-[300px] mx-auto mb-8"
                >
                  {msg}
                </motion.p>
                <motion.button
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  onClick={onClose}
                  className="w-full rounded-2xl bg-lime text-bg py-4 font-bold text-[16px] active:scale-95 transition-transform"
                >
                  Let&apos;s go
                </motion.button>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
