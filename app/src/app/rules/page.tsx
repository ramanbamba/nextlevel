"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { COACHING_RULES } from "@/data/coachingRules";
import { useAppStore } from "@/store/useAppStore";
import { AlertOctagon, RotateCcw, X, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

function RestartSheet({ onClose }: { onClose: () => void }) {
  const { restartProgram, clearLiftingHistory, clearCheckIns } = useAppStore();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [confirmed, setConfirmed] = useState(false);

  function handleRestart() {
    restartProgram(date);
    clearLiftingHistory();
    clearCheckIns();
    onClose();
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-bg/85 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-[430px] bg-surface rounded-t-[32px] border border-border border-b-0 p-6 pb-12 space-y-6"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        <div className="flex justify-center pt-0 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-syne font-extrabold text-[22px] text-text leading-tight">Restart Program</h3>
            <p className="text-muted text-[13px] mt-1">Pick a new Day 1. Session history will be cleared.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-surface2 border border-border text-muted active:scale-90 transition-transform">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => setDate(new Date().toISOString().slice(0, 10))}
            className={cn(
              "w-full text-left px-5 py-4 rounded-[18px] border transition-all",
              date === new Date().toISOString().slice(0, 10)
                ? "bg-lime/10 border-lime/40"
                : "bg-surface2 border-border"
            )}
          >
            <p className={cn("font-bold text-[15px]", date === new Date().toISOString().slice(0, 10) ? "text-lime" : "text-text")}>
              Start from today
            </p>
            <p className="text-muted text-[13px] mt-0.5">{new Date().toISOString().slice(0, 10)}</p>
          </button>

          <div className="flex items-center gap-3 bg-surface2 border border-border rounded-[18px] px-5 py-4">
            <Calendar size={16} className="text-muted shrink-0" />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="flex-1 bg-transparent text-text font-medium text-[15px] outline-none"
            />
          </div>
        </div>

        <div className="bg-orange/5 border border-orange/20 rounded-2xl px-4 py-3 space-y-1">
          <p className="text-orange text-[11px] font-bold uppercase tracking-wider mb-1">What gets cleared</p>
          <p className="text-muted text-[13px] leading-relaxed">Session history · Skipped days · Check-in log · Phase cards</p>
          <p className="text-text text-[13px] font-medium mt-1">Your &ldquo;why&rdquo; is kept.</p>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <div
            onClick={() => setConfirmed(c => !c)}
            className={cn(
              "w-5 h-5 rounded border-2 flex items-center justify-center transition-all shrink-0 cursor-pointer",
              confirmed ? "bg-lime border-lime" : "border-border bg-surface2"
            )}
          >
            {confirmed && <span className="text-bg text-[11px] font-extrabold leading-none">✓</span>}
          </div>
          <span className="text-muted text-[13px]">I understand this cannot be undone</span>
        </label>

        <button
          onClick={handleRestart}
          disabled={!confirmed}
          className="w-full h-[56px] rounded-[18px] bg-orange/90 text-white font-bold text-[16px] flex items-center justify-center gap-2 disabled:opacity-30 transition-all active:scale-[0.98]"
        >
          <RotateCcw size={16} />
          Restart from {date}
        </button>
      </motion.div>
    </motion.div>
  );
}

export default function RulesPage() {
  const [showRestart, setShowRestart] = useState(false);

  const handleNuclearReset = () => {
    if (confirm("This deletes everything including your 'why' and onboarding. No recovery. Proceed?")) {
      localStorage.removeItem("gym-companion-store");
      window.location.href = "/";
    }
  };

  return (
    <>
      <AnimatePresence>
        {showRestart && <RestartSheet onClose={() => setShowRestart(false)} />}
      </AnimatePresence>

      <div className="p-5 space-y-4 pb-28 animate-slide-up">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
          <p className="text-lime text-[13px] font-bold uppercase tracking-[0.2em] mb-1">Non-Negotiables</p>
          <h1 className="font-syne text-[32px] font-extrabold text-text leading-tight">The Rules</h1>
        </motion.div>

        <div className="space-y-3">
          {COACHING_RULES.map((rule, i) => (
            <motion.div
              key={rule.number}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-[20px] p-5 bg-surface border border-border"
            >
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-lime flex items-center justify-center shrink-0 font-syne font-extrabold text-[13px] text-bg">
                  {rule.number}
                </span>
                <div>
                  <p className="font-bold text-[15px] text-text">{rule.title}</p>
                  <p className="text-muted text-[13px] mt-1 leading-relaxed">{rule.rule}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Danger Zone */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 pt-6 border-t border-border/50 space-y-3"
        >
          <div className="flex items-center gap-2 mb-2">
            <AlertOctagon size={14} className="text-muted/60" />
            <h2 className="text-muted/60 font-bold text-[11px] uppercase tracking-[0.18em]">Danger Zone</h2>
          </div>

          <button
            onClick={() => setShowRestart(true)}
            className="w-full flex items-center justify-between rounded-[18px] bg-surface border border-border px-5 py-4 active:scale-[0.98] transition-transform"
          >
            <div className="text-left">
              <p className="text-text font-bold text-[15px]">Restart Program</p>
              <p className="text-muted text-[13px] mt-0.5">Pick a new Day 1. Your &ldquo;why&rdquo; is kept.</p>
            </div>
            <RotateCcw size={18} className="text-muted shrink-0" />
          </button>

          <button
            onClick={handleNuclearReset}
            className="w-full rounded-[18px] bg-surface border border-red/10 text-red/50 font-medium text-[13px] py-3 active:scale-[0.98] transition-all active:border-red/30 active:text-red/80"
          >
            Wipe everything (nuclear)
          </button>
        </motion.div>
      </div>
    </>
  );
}
