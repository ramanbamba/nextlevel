"use client";

import { useMemo, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Database, Flame, Trophy, ChevronRight, X, Clock, Dumbbell, RotateCcw, Calendar, AlertOctagon } from "lucide-react";
import { cn } from "@/lib/utils";
import { calcWeeklyMuscleVolume, MUSCLE_COLOR } from "@/lib/muscleMap";
import { getBestsFromHistory } from "@/lib/prEngine";
import { SessionRecord } from "@/data/types";
import { PUSH_EXERCISES } from "@/data/pushExercises";
import { PULL_EXERCISES } from "@/data/pullExercises";
import { LEGS_EXERCISES } from "@/data/legsExercises";

const ALL_EXERCISES = [...PUSH_EXERCISES, ...PULL_EXERCISES, ...LEGS_EXERCISES];
const EXERCISE_NAME: Record<string, string> = Object.fromEntries(
  ALL_EXERCISES.map(e => [e.id, e.name])
);

const DAY_BADGE: Record<string, string> = {
  push:   "bg-lime/10 text-lime border-lime/25",
  pull:   "bg-blue/10 text-blue border-blue/25",
  legs:   "bg-orange/10 text-orange border-orange/25",
  cardio: "bg-green/10 text-green border-green/25",
  rest:   "bg-surface2 text-muted border-border",
};

function SessionSheet({ session, onClose }: { session: SessionRecord; onClose: () => void }) {
  const date = new Date(session.date);
  const dateStr = date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  const exerciseIds = Object.keys(session.completedSets).filter(id => id !== "cardio");
  const pains = Object.values(session.painLog);
  const avgPain = pains.length ? (pains.reduce((a, b) => a + b, 0) / pains.length).toFixed(1) : "0";

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-bg/85 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-[430px] bg-surface rounded-t-[32px] border border-border border-b-0 overflow-y-auto max-h-[85vh]"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        <div className="px-6 pt-3 pb-12 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <p className="text-muted text-[12px] font-medium mb-0.5">{dateStr}</p>
              <h3 className="font-syne font-extrabold text-[22px] text-text capitalize leading-tight">
                {session.day} Day
              </h3>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-surface2 border border-border text-muted active:scale-90 transition-transform"
            >
              <X size={16} />
            </button>
          </div>

          {/* Stats row */}
          <div className="flex gap-3">
            {[
              { label: "Volume", value: `${session.totalVolumeKg.toLocaleString()}kg` },
              { label: "Duration", value: `${session.durationMinutes}m` },
              { label: "Avg Pain", value: `${avgPain}/10` },
            ].map(s => (
              <div key={s.label} className="flex-1 bg-surface2 border border-border rounded-2xl py-3 text-center">
                <p className="font-syne font-bold text-[16px] text-text">{s.value}</p>
                <p className="text-muted text-[10px] font-bold uppercase tracking-wider mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Exercises */}
          {exerciseIds.length > 0 && (
            <div className="space-y-3">
              <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em]">Sets</p>
              {exerciseIds.map(exId => {
                const sets = session.completedSets[exId] ?? [];
                const name = EXERCISE_NAME[exId] ?? exId.replace(/-/g, " ");
                const painLevel = session.painLog[exId] ?? 0;
                return (
                  <div key={exId} className="bg-surface2 border border-border rounded-2xl px-4 py-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-text font-semibold text-[14px] leading-tight capitalize">{name}</p>
                      {painLevel > 0 && (
                        <span className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded",
                          painLevel > 3 ? "bg-red/20 text-red" : "bg-orange/20 text-orange"
                        )}>
                          Pain {painLevel}/10
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sets.map((s, i) => (
                        <span key={i} className="text-muted text-[13px] font-bold bg-surface border border-border rounded-lg px-2.5 py-1">
                          {s.weight}kg × {s.reps}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Cardio */}
          {(session.completedSets["cardio"] ?? []).length > 0 && (
            <div className="space-y-2">
              <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em]">Cardio</p>
              {session.completedSets["cardio"].map((s, i) => (
                <div key={i} className="bg-surface2 border border-border rounded-2xl px-4 py-3">
                  <p className="text-text font-semibold text-[14px]">{s.weight} min @ {s.reps}% incline</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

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

export default function LogView() {
  const { sessionHistory, programStartDate, skippedDays } = useAppStore();
  const [selectedSession, setSelectedSession] = useState<SessionRecord | null>(null);
  const [showRestart, setShowRestart] = useState(false);

  // ─── Adherence grid ─────────────────────────────────────────────────────
  const adherenceMap = useMemo(() => Array.from({ length: 56 }).map((_, i) => {
    if (!programStartDate) return { tracked: false, skipped: false, isFuture: true, date: "" };
    const targetDate = new Date(programStartDate);
    targetDate.setDate(targetDate.getDate() + i);
    targetDate.setHours(0, 0, 0, 0);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const dateStr  = targetDate.toISOString().slice(0, 10);
    const tracked  = sessionHistory.some(s => s.date.startsWith(dateStr));
    const skipped  = !tracked && skippedDays.some(s => s.date === dateStr);
    const isFuture = targetDate.getTime() > now.getTime();
    return { tracked, skipped, isFuture, date: dateStr };
  }), [sessionHistory, skippedDays, programStartDate]);

  // ─── Stats ───────────────────────────────────────────────────────────────
  const totalVolume   = sessionHistory.reduce((acc, s) => acc + s.totalVolumeKg, 0);
  const totalSessions = sessionHistory.length;

  // ─── Volume chart (last 14 sessions) ────────────────────────────────────
  const chartData = useMemo(() => [...sessionHistory].reverse().slice(-14), [sessionHistory]);
  const maxVolume = Math.max(...chartData.map(d => d.totalVolumeKg), 1);

  // ─── Muscle volume (this week) ───────────────────────────────────────────
  const muscleLoads = useMemo(
    () => calcWeeklyMuscleVolume(sessionHistory, programStartDate),
    [sessionHistory, programStartDate]
  );
  const maxMuscleVol = Math.max(...muscleLoads.map(m => m.volume), 1);

  // ─── Personal bests ──────────────────────────────────────────────────────
  const personalBests = useMemo(() => getBestsFromHistory(sessionHistory), [sessionHistory]);
  const pbEntries = Object.entries(personalBests)
    .map(([id, pb]) => ({ id, ...pb }))
    .sort((a, b) => b.e1RM - a.e1RM)
    .slice(0, 5);

  const recentSessions = useMemo(() => [...sessionHistory].slice(0, 15), [sessionHistory]);

  return (
    <>
    <AnimatePresence>
      {selectedSession && (
        <SessionSheet session={selectedSession} onClose={() => setSelectedSession(null)} />
      )}
      {showRestart && (
        <RestartSheet onClose={() => setShowRestart(false)} />
      )}
    </AnimatePresence>
    <div className="p-5 space-y-6 pb-24 animate-slide-up">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
        <p className="text-lime text-[13px] font-medium tracking-wide uppercase flex items-center gap-2 mb-1">
          <Database size={16} />
          Pain is Data
        </p>
        <h1 className="font-syne text-[32px] font-extrabold text-text leading-tight">
          System<br/>Telemetry
        </h1>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}
          className="bg-surface p-5 rounded-2xl border border-border"
        >
          <p className="text-muted text-[11px] font-bold uppercase tracking-wider mb-2">Total Yield</p>
          <p className="font-syne text-[24px] font-bold text-text">
            {totalVolume.toLocaleString()}<span className="text-[14px] text-muted ml-1">kg</span>
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 }}
          className="bg-surface p-5 rounded-2xl border border-border"
        >
          <p className="text-muted text-[11px] font-bold uppercase tracking-wider mb-2">Engagements</p>
          <p className="font-syne text-[24px] font-bold text-text">
            {totalSessions}<span className="text-[14px] text-muted ml-1">sessions</span>
          </p>
        </motion.div>
      </div>

      {/* ── Muscle Load — This Week ───────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-surface p-6 rounded-[24px] border border-border"
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="font-syne text-[18px] font-bold text-text">Muscle Load</h2>
          <span className="text-muted text-[11px] font-bold uppercase tracking-wider">This Week</span>
        </div>

        {muscleLoads.length > 0 ? (
          <div className="space-y-3">
            {muscleLoads.slice(0, 7).map(({ muscle, volume }, i) => {
              const pct      = (volume / maxMuscleVol) * 100;
              const colorCls = MUSCLE_COLOR[muscle] ?? "bg-muted";

              return (
                <div key={muscle}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-text text-[13px] font-semibold">{muscle}</span>
                    <span className="text-muted text-[11px] font-mono">{volume.toLocaleString()}kg</span>
                  </div>
                  <div className="h-1.5 bg-surface2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, delay: 0.15 + i * 0.05, ease: "easeOut" }}
                      className={cn("h-full rounded-full", colorCls)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-20 flex items-center justify-center border border-dashed border-border rounded-xl">
            <p className="text-muted text-[13px] font-medium">Log a session to see muscle distribution.</p>
          </div>
        )}
      </motion.div>

      {/* ── Personal Bests ───────────────────────────────────────────── */}
      {pbEntries.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="bg-surface p-6 rounded-[24px] border border-border"
        >
          <div className="flex justify-between items-center mb-5">
            <h2 className="font-syne text-[18px] font-bold text-text">Personal Records</h2>
            <Trophy size={18} className="text-lime" />
          </div>
          <div className="space-y-3">
            {pbEntries.map(pb => {
              // Derive a readable exercise name from the exercise data
              const label = pb.id
                .split("-")
                .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                .join(" ");
              return (
                <div key={pb.id} className="flex items-center justify-between py-1">
                  <div>
                    <p className="text-text font-semibold text-[13px] leading-tight">{label}</p>
                    <p className="text-muted text-[11px] mt-0.5">
                      {pb.weight}kg × {pb.reps} reps
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lime font-syne font-bold text-[16px]">{pb.e1RM}kg</p>
                    <p className="text-muted text-[10px] uppercase font-bold tracking-wider">e1RM</p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* ── Consistency Grid ─────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="bg-surface p-6 rounded-[24px] border border-border"
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-syne text-[18px] font-bold text-text">Consistency Grid</h2>
          <Flame size={18} className="text-orange" />
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {adherenceMap.map((day, i) => (
            <div
              key={i}
              className={cn(
                "aspect-square rounded-[4px] transition-colors",
                day.isFuture
                  ? "bg-surface2/30"
                  : day.tracked
                  ? "bg-lime shadow-[0_0_8px_rgba(200,241,53,0.3)]"
                  : day.skipped
                  ? "bg-orange/35"
                  : "bg-surface2"
              )}
            />
          ))}
        </div>
        <div className="flex justify-between items-center mt-3 px-1">
          <p className="text-[10px] text-muted font-bold uppercase tracking-widest">Wk 1</p>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-[2px] bg-lime" />
              <span className="text-[9px] text-muted font-bold uppercase tracking-wider">Done</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-[2px] bg-orange/40" />
              <span className="text-[9px] text-muted font-bold uppercase tracking-wider">Skipped</span>
            </div>
          </div>
          <p className="text-[10px] text-muted font-bold uppercase tracking-widest">Wk 8</p>
        </div>
      </motion.div>

      {/* ── Volume Progression Chart ─────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
        className="bg-surface p-6 rounded-[24px] border border-border"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-syne text-[18px] font-bold text-text">Volume Progression</h2>
          <Activity size={18} className="text-blue" />
        </div>

        {chartData.length > 0 ? (
          <div className="h-40 flex items-end gap-2">
            {chartData.map((session, i) => {
              const heightPct = (session.totalVolumeKg / maxVolume) * 100;
              const pains     = Object.values(session.painLog);
              const avgPain   = pains.length ? pains.reduce((a, b) => a + b, 0) / pains.length : 0;
              const painColor = avgPain > 3 ? "bg-red" : avgPain > 0 ? "bg-orange" : "bg-lime";

              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-2 group relative">
                  <div className={cn("w-2 h-2 rounded-full absolute -top-4 opacity-50", painColor)} />
                  <div
                    className="w-full bg-blue rounded-t-[4px] transition-all relative overflow-hidden"
                    style={{ height: `${heightPct}%` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-32 flex items-center justify-center border border-dashed border-border rounded-xl">
            <p className="text-muted text-[13px] font-medium">Insufficient telemetry data.</p>
          </div>
        )}
        <div className="mt-4 flex gap-4 justify-center">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-lime" />
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Nominal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-orange" />
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Friction</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-red" />
            <span className="text-[10px] text-muted uppercase font-bold tracking-wider">Critical</span>
          </div>
        </div>
      </motion.div>

      {/* ── Recent Sessions ──────────────────────────────────────── */}
      {recentSessions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-surface rounded-[24px] border border-border overflow-hidden"
        >
          <div className="flex justify-between items-center px-6 py-5 border-b border-border/50">
            <h2 className="font-syne text-[18px] font-bold text-text">Sessions</h2>
            <Dumbbell size={18} className="text-muted" />
          </div>
          <div className="divide-y divide-border/50">
            {recentSessions.map(session => {
              const date = new Date(session.date);
              const dateStr = date.toLocaleDateString("en-IN", {
                weekday: "short", day: "numeric", month: "short",
              });
              const pains = Object.values(session.painLog);
              const avgPain = pains.length
                ? pains.reduce((a, b) => a + b, 0) / pains.length
                : 0;

              return (
                <button
                  key={session.id}
                  onClick={() => setSelectedSession(session)}
                  className="w-full flex items-center gap-4 px-6 py-4 active:bg-surface2 transition-colors text-left"
                >
                  <span className={cn(
                    "text-[11px] font-bold uppercase tracking-wider border rounded-lg px-2 py-1 shrink-0",
                    DAY_BADGE[session.day] ?? DAY_BADGE.rest
                  )}>
                    {session.day}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-text font-semibold text-[14px] leading-tight">{dateStr}</p>
                    <p className="text-muted text-[12px] mt-0.5">
                      {session.totalVolumeKg.toLocaleString()}kg · {session.durationMinutes}m
                      {avgPain > 0 && (
                        <span className={cn("ml-2 font-bold", avgPain > 3 ? "text-red" : "text-orange")}>
                          · pain {avgPain.toFixed(1)}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Clock size={12} className="text-muted" />
                    <span className="text-muted text-[12px] font-medium">{session.durationMinutes}m</span>
                    <ChevronRight size={14} className="text-muted ml-1" />
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
      {/* ── Danger Zone ─────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="pt-2 border-t border-border/30 space-y-2"
      >
        <div className="flex items-center gap-2 mb-3">
          <AlertOctagon size={12} className="text-muted/40" />
          <p className="text-muted/40 font-bold text-[10px] uppercase tracking-[0.18em]">Danger Zone</p>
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
          onClick={() => {
            if (confirm("This deletes everything including your 'why' and onboarding. No recovery. Proceed?")) {
              localStorage.removeItem("gym-companion-store");
              window.location.href = "/";
            }
          }}
          className="w-full rounded-[18px] bg-surface border border-red/10 text-red/50 font-medium text-[13px] py-3 active:scale-[0.98] transition-all active:border-red/30 active:text-red/80"
        >
          Wipe everything (nuclear)
        </button>
      </motion.div>
    </div>
    </>
  );
}
