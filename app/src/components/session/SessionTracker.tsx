"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import { getProgramDay } from "@/lib/getProgramDay";
import { getCurrentWeek } from "@/lib/getWeekPhase";
import { useAppStore } from "@/store/useAppStore";
import { PUSH_EXERCISES } from "@/data/pushExercises";
import { PULL_EXERCISES } from "@/data/pullExercises";
import { LEGS_EXERCISES } from "@/data/legsExercises";
import { Exercise, TrainingDay } from "@/data/types";
import { CONSTRAINTS } from "@/data/constraints";
import { getBestsFromHistory, checkPR, calcE1RM, getRestDuration, PRType } from "@/lib/prEngine";
import { getPreSessionBrief, getPostSessionDebrief } from "@/lib/coachVoice";
import { getPhase } from "@/lib/getWeekPhase";
import { playPRSound, playSetCompleteSound, playRestEndSound } from "@/lib/sounds";
import { requestPermission, scheduleNotificationsForToday } from "@/lib/notifications";
import { STRETCH_SEQUENCES, estimateSequenceDuration } from "@/data/stretches/sequences";
import { CARDIO_SESSION } from "@/data/cardio";
import PainProtocolModal from "./PainProtocolModal";
import QuickLogModal from "./QuickLogModal";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2, Flame, Play, Square, Activity, Dumbbell, Check,
  Trophy, Timer, MessageSquare, ShieldAlert, Zap, ChevronLeft, ChevronRight, BookOpen, Droplets,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { haptics } from "@/lib/haptics";

// ─── Constants ────────────────────────────────────────────────────────────────

const EXERCISES_BY_DAY: Record<string, Exercise[]> = {
  push: PUSH_EXERCISES,
  pull: PULL_EXERCISES,
  legs: LEGS_EXERCISES,
};

// ─── Types ────────────────────────────────────────────────────────────────────

type SessionPREntry = {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  e1RM: number;
  type: PRType;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getProgressionForWeek(exercise: Exercise, week: number) {
  const band = exercise.progression.find((p) => {
    const [start, end] = p.weeks.split("–").map(Number);
    return week >= start && week <= end;
  });
  return band ?? exercise.progression[0];
}

function useElapsed(startTime: number | null) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!startTime) return;
    const id = setInterval(
      () => setElapsed(Math.floor((Date.now() - startTime) / 1000)),
      1000
    );
    return () => clearInterval(id);
  }, [startTime]);
  return elapsed;
}

// ─── Rest Timer hook ──────────────────────────────────────────────────────────

function useRestTimer() {
  const [restState, setRestState] = useState<{
    active: boolean;
    remaining: number;
    total: number;
    exerciseId: string | null;
    cue: string | null;
  }>({ active: false, remaining: 0, total: 0, exerciseId: null, cue: null });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = useCallback(
    (exId: string, duration: number, cue: string) => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setRestState({ active: true, remaining: duration, total: duration, exerciseId: exId, cue });

      intervalRef.current = setInterval(() => {
        setRestState((prev) => {
          if (!prev.active) return prev;
          const next = prev.remaining - 1;

          if (next === 10 || next === 3 || next === 2 || next === 1) haptics.light();
          if (next === 0) { haptics.success(); playRestEndSound(); }

          if (next <= 0) {
            clearInterval(intervalRef.current!);
            return { ...prev, active: false, remaining: 0 };
          }
          return { ...prev, remaining: next };
        });
      }, 1000);
    },
    []
  );

  const dismiss = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setRestState({ active: false, remaining: 0, total: 0, exerciseId: null, cue: null });
  }, []);

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  return { restState, startRest: start, dismissRest: dismiss };
}

// ─── Rest Timer UI ────────────────────────────────────────────────────────────

function RestTimerCard({
  remaining,
  total,
  cue,
  onDismiss,
}: {
  remaining: number;
  total: number;
  cue: string | null;
  onDismiss: () => void;
}) {
  const pct = total > 0 ? (remaining / total) * 100 : 0;
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const isUrgent = remaining <= 10;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.2 }}
      className="rounded-[20px] bg-surface border border-border overflow-hidden"
    >
      {/* Progress bar */}
      <div className="h-1 bg-surface2">
        <div
          className={cn(
            "h-full transition-all duration-1000",
            isUrgent ? "bg-lime animate-pulse" : "bg-lime/60"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="p-4 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Timer size={16} className={isUrgent ? "text-lime" : "text-muted"} />
          <span
            className={cn(
              "font-syne font-extrabold text-[22px] tabular-nums leading-none",
              isUrgent ? "text-lime" : "text-text"
            )}
          >
            {mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : secs}
          </span>
          <span className="text-muted text-[12px] font-medium">rest</span>
        </div>

        {cue && (
          <p className="flex-1 text-muted text-[12px] leading-tight line-clamp-2 italic">
            "{cue}"
          </p>
        )}

        <button
          onClick={onDismiss}
          className="shrink-0 rounded-xl bg-surface2 border border-border px-3 py-2 text-[12px] font-bold text-muted active:scale-95 transition-transform"
        >
          Skip
        </button>
      </div>
    </motion.div>
  );
}

// ─── PR Toast ─────────────────────────────────────────────────────────────────

function PRToast({
  entry,
  onDismiss,
}: {
  entry: SessionPREntry;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3500);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.95 }}
      transition={{ type: "spring", damping: 18, stiffness: 280 }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-40px)] max-w-[390px]"
    >
      <div className="flex items-center gap-3 bg-lime rounded-2xl px-4 py-3 shadow-[0_8px_32px_rgba(200,241,53,0.35)]">
        <Trophy size={20} className="text-bg shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-bg font-syne font-extrabold text-[14px] leading-tight">
            Personal Record
          </p>
          <p className="text-bg/70 text-[12px] font-medium truncate">
            {entry.exerciseName} — {entry.weight}kg × {entry.reps} · e1RM {entry.e1RM}kg
          </p>
        </div>
        <button onClick={onDismiss} className="text-bg/60 text-[16px] font-bold px-1">×</button>
      </div>
    </motion.div>
  );
}

// ─── Skip Sheet ───────────────────────────────────────────────────────────────

const SKIP_REASONS = ["Travel", "Illness", "Injury flare", "Life got in the way", "Rest needed"];

function SkipSheet({
  day,
  onSkip,
  onClose,
}: {
  day: string;
  onSkip: (reason: string) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [custom, setCustom]     = useState("");

  const reason = selected === "other" ? custom : selected ?? "";

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-bg/85 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-[430px] bg-surface rounded-t-[32px] border border-border border-b-0 p-6 pb-12 space-y-5"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        <div className="flex justify-center pt-0 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div>
          <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em] mb-1">Logging skip</p>
          <h3 className="font-syne font-extrabold text-[20px] text-text capitalize leading-tight">{day} Day</h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {SKIP_REASONS.map(r => (
            <button
              key={r}
              onClick={() => { setSelected(r); haptics.light(); }}
              className={cn(
                "rounded-xl px-4 py-2.5 text-[13px] font-semibold border transition-all active:scale-95",
                selected === r
                  ? "bg-surface2 border-text/40 text-text"
                  : "bg-surface2 border-border text-muted"
              )}
            >
              {r}
            </button>
          ))}
          <button
            onClick={() => { setSelected("other"); haptics.light(); }}
            className={cn(
              "rounded-xl px-4 py-2.5 text-[13px] font-semibold border transition-all active:scale-95",
              selected === "other"
                ? "bg-surface2 border-text/40 text-text"
                : "bg-surface2 border-border text-muted"
            )}
          >
            Other
          </button>
        </div>

        {selected === "other" && (
          <input
            type="text"
            value={custom}
            onChange={e => setCustom(e.target.value)}
            placeholder="What came up?"
            className="w-full bg-surface2 border border-border rounded-xl px-4 py-3 text-text text-[15px] outline-none focus:border-muted/60 placeholder:text-muted/50"
          />
        )}

        <button
          onClick={() => { onSkip(reason || "No reason given"); haptics.success(); }}
          className="w-full h-[52px] rounded-[18px] bg-surface2 border border-border text-text font-bold text-[15px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          Log and move on
        </button>
      </motion.div>
    </motion.div>
  );
}

// ─── Form Sheet ───────────────────────────────────────────────────────────────

function FormSheet({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-bg/85 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-[430px] bg-surface rounded-t-[32px] border border-border border-b-0 overflow-y-auto max-h-[88vh]"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        <div className="px-6 pt-3 pb-14 space-y-7">
          {/* Title */}
          <div>
            <h3 className="font-syne font-extrabold text-[22px] text-text leading-tight">{ex.name}</h3>
            {ex.gripNote && (
              <div className="mt-3 bg-orange/10 border border-orange/25 rounded-2xl px-4 py-3">
                <p className="text-orange font-bold text-[14px] leading-snug">{ex.gripNote}</p>
              </div>
            )}
          </div>

          {/* Key cues */}
          <div>
            <p className="text-lime text-[11px] font-bold uppercase tracking-[0.18em] mb-4">Key Cues</p>
            <div className="space-y-4">
              {ex.cues.map((cue, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="font-syne font-extrabold text-[20px] text-lime leading-tight shrink-0 w-6 tabular-nums">{i + 1}</span>
                  <p className="text-text text-[18px] leading-snug font-medium">{cue}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Common mistakes */}
          <div>
            <p className="text-red text-[11px] font-bold uppercase tracking-[0.18em] mb-4">Don&apos;t</p>
            <div className="space-y-4">
              {ex.commonMistakes.map((m, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="font-bold text-[20px] text-red/50 leading-tight shrink-0 w-6">×</span>
                  <p className="text-muted text-[17px] leading-snug">{m}</p>
                </div>
              ))}
            </div>
          </div>

          {/* the athlete's note */}
          {ex.ramanNote && (
            <div className="bg-surface2 border border-border rounded-2xl p-5">
              <p className="text-muted text-[14px] leading-relaxed italic">&ldquo;{ex.ramanNote}&rdquo;</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SessionTracker() {
  const {
    activeSession, startSession, completeSet, logPain, endSession, skipDay,
    programStartDate, sessionHistory, getTodayCheckIn,
  } = useAppStore();

  const elapsed = useElapsed(activeSession.startTime);
  const { restState, startRest, dismissRest } = useRestTimer();

  const [painTarget, setPainTarget]             = useState<string | null>(null);
  const [pendingWeight, setPendingWeight]        = useState<Record<string, string>>({});
  const [pendingReps, setPendingReps]            = useState<Record<string, string>>({});
  const [pendingIncline, setPendingIncline]      = useState<string>("");
  const [lastLogTime, setLastLogTime]            = useState<number>(Date.now());
  const [showTerminateConfirm, setShowTerminateConfirm] = useState(false);
  const [summaryData, setSummaryData]            = useState<{
    duration: number;
    volume: number;
    avgPain: number;
    prs: SessionPREntry[];
    day: TrainingDay;
    debrief: { headline: string; wellDone: string; fixNext: string };
  } | null>(null);
  const [sessionPRs, setSessionPRs]             = useState<SessionPREntry[]>([]);
  const [visiblePRToast, setVisiblePRToast]     = useState<SessionPREntry | null>(null);
  const [showQuickLog, setShowQuickLog]         = useState(false);
  const [focusedExIndex, setFocusedExIndex]     = useState(0);
  const [showFormSheet, setShowFormSheet]       = useState(false);
  const [formSheetEx, setFormSheetEx]           = useState<Exercise | null>(null);
  const [expandedPain, setExpandedPain]         = useState<Record<string, boolean>>({});
  const [showSkipSheet, setShowSkipSheet]       = useState(false);
  const notificationScheduled                   = useRef(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wakeLockRef                             = useRef<any>(null);

  const today     = getProgramDay(programStartDate);
  const week      = getCurrentWeek(programStartDate);
  const phase     = getPhase(week);
  const exercises = EXERCISES_BY_DAY[today] ?? [];
  const isRest    = today === "rest";
  const isCardio  = today === "cardio";
  const todayCheckIn = getTodayCheckIn();

  // Personal bests derived from history — memoised, recomputed only when history changes
  const personalBests = useMemo(() => getBestsFromHistory(sessionHistory), [sessionHistory]);

  const idleTimeSeconds = Math.floor((Date.now() - lastLogTime) / 1000);
  const isIdle = idleTimeSeconds > 180 && !!activeSession.day;

  // Pre-fill weights from last session when a session becomes active
  useEffect(() => {
    if (!activeSession.day) return;
    const newWeights: Record<string, string> = {};
    const newReps: Record<string, string>    = {};
    for (const ex of exercises) {
      for (const record of sessionHistory) {
        const sets = record.completedSets[ex.id];
        if (sets && sets.length > 0) {
          newWeights[ex.id] = sets[0].weight.toString(); // first set = typical working weight
          newReps[ex.id]    = sets[0].reps.toString();
          break;
        }
      }
    }
    if (Object.keys(newWeights).length > 0) {
      setPendingWeight(newWeights);
      setPendingReps(newReps);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession.day]);

  // Request notification permission once per session start
  useEffect(() => {
    if (!activeSession.day || notificationScheduled.current) return;
    notificationScheduled.current = true;
    requestPermission().then(granted => {
      if (granted) {
        scheduleNotificationsForToday(true);
      }
    });
  }, [activeSession.day]);

  // Screen wake lock — keep display on during an active session
  useEffect(() => {
    if (!activeSession.day) return;
    if ("wakeLock" in navigator) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (navigator as any).wakeLock.request("screen").then((lock: any) => {
        wakeLockRef.current = lock;
      }).catch(() => {});
    }
    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, [activeSession.day]);

  // Reset focus to first exercise when a new session starts
  useEffect(() => {
    if (activeSession.day) setFocusedExIndex(0);
  }, [activeSession.day]);

  // ─── Helpers ─────────────────────────────────────────────────────────────

  const getGhostData = (exId: string) => {
    for (const record of sessionHistory) {
      if (record.completedSets[exId]?.length > 0) return record.completedSets[exId];
    }
    return null;
  };

  const getCueForSet = (ex: Exercise, setIndex: number) =>
    ex.cues[setIndex % ex.cues.length] ?? null;

  // ─── Actions ─────────────────────────────────────────────────────────────

  function handleCompleteSet(exId: string, overrideWeight?: number, overrideReps?: number) {
    const weight = overrideWeight ?? (parseFloat(pendingWeight[exId] ?? "0") || 0);
    const reps   = overrideReps   ?? (parseInt(pendingReps[exId]   ?? "0") || 0);
    if (weight === 0 || reps === 0) return;

    // PR check — compare against all-time history bests
    const prType = checkPR(exId, weight, reps, personalBests);
    if (prType) {
      const ex   = exercises.find(e => e.id === exId);
      const e1rm = calcE1RM(weight, reps);
      const entry: SessionPREntry = {
        exerciseId: exId,
        exerciseName: ex?.name ?? exId,
        weight, reps, e1RM: e1rm, type: prType,
      };
      setSessionPRs(prev => {
        const without = prev.filter(p => p.exerciseId !== exId);
        return [...without, entry];
      });
      setVisiblePRToast(entry);
      haptics.success();
      playPRSound();
    } else {
      haptics.success();
      playSetCompleteSound();
    }

    // Check if this set completes the exercise — used for auto-advance
    const exForProgress = exercises.find(e => e.id === exId);
    const progForEx = exForProgress ? getProgressionForWeek(exForProgress, week) : null;
    const setsBeforeThis = (activeSession.completedSets[exId] ?? []).length;
    const willCompleteEx = progForEx ? (setsBeforeThis + 1 >= progForEx.sets) : false;

    completeSet(exId, weight, reps);
    if (overrideWeight === undefined) {
      setPendingWeight(prev => ({ ...prev, [exId]: "" }));
      setPendingReps(prev => ({ ...prev, [exId]: "" }));
    }
    setLastLogTime(Date.now());

    // Auto-advance focus to next exercise 2s after completing all sets
    if (willCompleteEx && exId === exercises[focusedExIndex]?.id) {
      setTimeout(() => {
        setFocusedExIndex(prev => {
          const next = prev + 1;
          return next < exercises.length ? next : prev;
        });
      }, 2200);
    }

    // Start rest timer
    const ex        = exercises.find(e => e.id === exId);
    const doneSets  = (activeSession.completedSets[exId] ?? []).length;
    const cue       = ex ? getCueForSet(ex, doneSets) : null;
    startRest(exId, getRestDuration(exId, week), cue ?? "");
  }

  function handleStepper(exId: string, field: "weight" | "reps", delta: number) {
    const isWeight = field === "weight";
    const current  = parseFloat(isWeight ? (pendingWeight[exId] || "0") : (pendingReps[exId] || "0"));
    const next     = Math.max(0, current + delta);
    if (isWeight) setPendingWeight(p => ({ ...p, [exId]: next.toString() }));
    else          setPendingReps(p =>   ({ ...p, [exId]: next.toString() }));
    haptics.light();
  }

  function handleTerminate() {
    if (Object.keys(activeSession.completedSets).length === 0) {
      endSession();
      return;
    }
    setShowTerminateConfirm(true);
  }

  function confirmTerminate() {
    const allSets  = Object.values(activeSession.completedSets).flat();
    const duration = Math.round((Date.now() - (activeSession.startTime || Date.now())) / 60000);
    const volume   = allSets.reduce((acc, s) => acc + s.weight * s.reps, 0);
    const pains    = Object.values(activeSession.painLog);
    const avgPain  = pains.length ? pains.reduce((a, b) => a + b, 0) / pains.length : 0;

    const prevSameDay = sessionHistory.find(s => s.day === activeSession.day) ?? null;
    const debrief = getPostSessionDebrief({
      day: activeSession.day!,
      week,
      completedSets: activeSession.completedSets,
      painLog: activeSession.painLog,
      prCount: sessionPRs.length,
      prNames: sessionPRs.map(p => p.exerciseName),
      totalVolumeKg: volume,
      prevSameDay,
    });

    setSummaryData({ duration, volume, avgPain, prs: sessionPRs, day: activeSession.day!, debrief });
    endSession();
    dismissRest();
    setShowTerminateConfirm(false);
    setSessionPRs([]);
    haptics.success();
  }

  function handlePainLog(exId: string, level: number) {
    logPain(exId, level);
    setLastLogTime(Date.now());
    if (level > CONSTRAINTS.painProtocol.ceiling) {
      haptics.warning();
      setPainTarget(exId);
    }
  }

  // ─── Rest state ───────────────────────────────────────────────────────────
  const isResting = restState.active && !!activeSession.day;

  // ─── Rest screen ──────────────────────────────────────────────────────────
  if (isRest) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-5 pt-8 space-y-6">
        <div>
          <p className="text-muted text-[13px] font-medium tracking-wide uppercase mb-1">Status</p>
          <h1 className="font-syne text-[32px] font-extrabold text-text">Recovery Phase</h1>
        </div>
        <div className="bg-surface border border-border p-6 rounded-3xl">
          <p className="text-muted leading-relaxed">
            Muscles are torn in the gym, fed in the kitchen, and built in bed. Rest today.
          </p>
        </div>
      </motion.div>
    );
  }

  // ─── Summary screen ───────────────────────────────────────────────────────
  if (summaryData) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="p-5 pt-12 space-y-6 flex flex-col items-center min-h-[70vh]"
      >
        <div className="w-24 h-24 rounded-full bg-lime/10 flex items-center justify-center">
          <CheckCircle2 size={48} className="text-lime" />
        </div>

        <div className="text-center space-y-1">
          <p className="text-lime text-[13px] font-bold uppercase tracking-[0.2em]">Mission Accomplished</p>
          <h1 className="font-syne text-[42px] font-extrabold text-text leading-tight">
            Protocol<br/>Secured
          </h1>
        </div>

        {/* Stats */}
        <div className="w-full bg-surface border border-border rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-border/50 pb-4">
            <span className="text-muted font-medium">Total Yield</span>
            <span className="text-text font-syne font-bold text-[20px]">{summaryData.volume.toLocaleString()}kg</span>
          </div>
          <div className="flex justify-between items-center border-b border-border/50 pb-4">
            <span className="text-muted font-medium">Duration</span>
            <span className="text-text font-syne font-bold text-[20px]">{summaryData.duration}m</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted font-medium">Avg Pain</span>
            <span className={cn("font-syne font-bold text-[20px]",
              summaryData.avgPain > 3 ? "text-red" : summaryData.avgPain > 0 ? "text-orange" : "text-lime"
            )}>
              {summaryData.avgPain.toFixed(1)}/10
            </span>
          </div>
        </div>

        {/* Recovery window */}
        <div className="w-full bg-surface border border-border rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Droplets size={14} className="text-blue" />
            <p className="text-blue text-[11px] font-bold uppercase tracking-[0.15em]">Recovery Window</p>
          </div>
          <div className="space-y-3">
            {[
              "500ml water — drink now",
              "Creatine 5g + protein — within 30 min",
              "Diclofenac gel on wrist / knee if inflamed",
            ].map((tip, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-lime/70 shrink-0" />
                <p className="text-muted text-[13px]">{tip}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Coach debrief */}
        <div className="w-full bg-surface border border-border rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare size={14} className="text-lime" />
            <p className="text-lime text-[11px] font-bold uppercase tracking-[0.15em]">Coach Debrief</p>
          </div>
          <p className="text-text text-[14px] leading-relaxed font-medium">
            {summaryData.debrief.headline}
          </p>
          <div className="border-t border-border/50 pt-4 space-y-3">
            <div>
              <p className="text-green text-[10px] font-bold uppercase tracking-wider mb-1">Well done</p>
              <p className="text-muted text-[13px] leading-relaxed">{summaryData.debrief.wellDone}</p>
            </div>
            <div>
              <p className="text-orange text-[10px] font-bold uppercase tracking-wider mb-1">Next session</p>
              <p className="text-muted text-[13px] leading-relaxed">{summaryData.debrief.fixNext}</p>
            </div>
          </div>
        </div>

        {/* PRs earned this session */}
        {summaryData.prs.length > 0 && (
          <div className="w-full">
            <div className="flex items-center gap-2 mb-3">
              <Trophy size={16} className="text-lime" />
              <p className="text-text font-syne font-bold text-[16px]">
                {summaryData.prs.length} Personal Record{summaryData.prs.length > 1 ? "s" : ""} Set
              </p>
            </div>
            <div className="space-y-2">
              {summaryData.prs.map(pr => (
                <div
                  key={pr.exerciseId}
                  className="flex items-center justify-between bg-lime/10 border border-lime/20 rounded-2xl px-4 py-3"
                >
                  <div>
                    <p className="text-lime font-bold text-[13px] leading-tight">{pr.exerciseName}</p>
                    <p className="text-muted text-[11px] mt-0.5">
                      {pr.weight}kg × {pr.reps} · e1RM {pr.e1RM}kg
                    </p>
                  </div>
                  <span className="text-lime text-[10px] font-bold uppercase tracking-wider border border-lime/30 rounded px-2 py-0.5">
                    {pr.type === "weight" ? "Weight PR" : "e1RM PR"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Post-session stretch bridge */}
        {(() => {
          const postIds = STRETCH_SEQUENCES[summaryData.day]?.post ?? [];
          if (postIds.length === 0) return null;
          const mins = estimateSequenceDuration(postIds);
          return (
            <Link
              href="/stretch/post"
              className="w-full block bg-surface border border-border rounded-3xl p-5 active:scale-[0.98] transition-transform"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-lime text-[10px] font-bold uppercase tracking-[0.18em]">Up Next</p>
                  <p className="text-text font-syne font-bold text-[17px] leading-tight">Post-Workout Cool-Down</p>
                  <p className="text-muted text-[13px]">{postIds.length} movements · ~{mins} min</p>
                </div>
                <div className="shrink-0 w-12 h-12 rounded-2xl bg-lime/10 border border-lime/20 flex items-center justify-center mt-0.5">
                  <Activity size={22} className="text-lime" />
                </div>
              </div>
              <div className="mt-4 w-full rounded-xl bg-lime/10 border border-lime/20 py-3 text-center text-lime font-bold text-[14px]">
                Start Cool-Down →
              </div>
            </Link>
          );
        })()}

        <button
          onClick={() => setSummaryData(null)}
          className="w-full rounded-[24px] font-bold bg-surface border border-border text-text min-h-[56px] text-[16px] flex items-center justify-center gap-2 transition-transform active:scale-95"
        >
          Return to Base
        </button>
      </motion.div>
    );
  }

  // ─── Pre-session screen ───────────────────────────────────────────────────
  if (!activeSession.day) {
    const brief = getPreSessionBrief(today as TrainingDay, week, todayCheckIn);

    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-5 pt-8 pb-10 space-y-5"
      >
        {/* Header */}
        <div className="pt-2">
          <p className="text-lime text-[13px] font-bold uppercase tracking-[0.2em] mb-1">
            Week {week} · Phase {phase}
          </p>
          <h1 className="font-syne text-[38px] font-extrabold text-text leading-tight capitalize">
            {today} Day
          </h1>
        </div>

        {/* Brief — main coach note */}
        {brief.headline && (
          <div className="bg-surface border border-border rounded-[20px] p-5">
            <div className="flex items-center gap-2 mb-3">
              <MessageSquare size={14} className="text-lime" />
              <p className="text-lime text-[11px] font-bold uppercase tracking-[0.15em]">Coach Briefing</p>
            </div>
            <p className="text-text text-[14px] leading-relaxed">{brief.headline}</p>
          </div>
        )}

        {/* Key call */}
        {brief.keyCall && (
          <div className="bg-surface border border-border rounded-[20px] p-5">
            <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em] mb-2">Key Call</p>
            <p className="text-text text-[14px] leading-relaxed font-medium">"{brief.keyCall}"</p>
          </div>
        )}

        {/* Constraint reminder */}
        {brief.constraint && (
          <div className="bg-orange/5 border border-orange/25 rounded-[20px] p-4 flex items-start gap-3">
            <ShieldAlert size={16} className="text-orange shrink-0 mt-0.5" />
            <p className="text-orange text-[13px] leading-relaxed font-medium">{brief.constraint}</p>
          </div>
        )}

        {/* Readiness note */}
        {brief.readinessNote && (
          <div className="bg-blue/5 border border-blue/25 rounded-[20px] p-4">
            <p className="text-blue text-[13px] leading-relaxed">{brief.readinessNote}</p>
          </div>
        )}

        {/* Today's exercise list */}
        {exercises.length > 0 && (
          <div className="bg-surface border border-border rounded-[20px] p-5">
            <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em] mb-3">Today's Protocol</p>
            <div className="space-y-2">
              {exercises.map((ex, i) => (
                <div key={ex.id} className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-surface2 border border-border flex items-center justify-center text-[10px] font-bold text-muted shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-text text-[13px] font-medium">{ex.name}</span>
                  {ex.gripNote && (
                    <span className="ml-auto text-orange text-[10px] font-bold uppercase tracking-wider shrink-0">
                      Constraint
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Warmup bridge */}
        {(() => {
          const preIds = STRETCH_SEQUENCES[today as TrainingDay]?.pre ?? [];
          if (preIds.length === 0) return null;
          const warmupMins = estimateSequenceDuration(preIds);
          return (
            <Link
              href="/stretch/pre"
              className="w-full flex items-center justify-between bg-surface border border-border rounded-[20px] px-5 py-4 active:scale-[0.98] transition-transform"
            >
              <div>
                <p className="text-lime text-[10px] font-bold uppercase tracking-[0.18em] mb-0.5">Do This First</p>
                <p className="text-text font-syne font-bold text-[16px]">Dynamic Warm-Up</p>
                <p className="text-muted text-[13px] mt-0.5">{preIds.length} movements · ~{warmupMins} min</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-lime/10 border border-lime/20 flex items-center justify-center shrink-0">
                <Activity size={20} className="text-lime" />
              </div>
            </Link>
          );
        })()}

        {/* Skip Sheet */}
        <AnimatePresence>
          {showSkipSheet && (
            <SkipSheet
              day={today}
              onSkip={(reason) => {
                skipDay(today as TrainingDay, reason);
                setShowSkipSheet(false);
              }}
              onClose={() => setShowSkipSheet(false)}
            />
          )}
        </AnimatePresence>

        {/* Start button */}
        <button
          onClick={() => startSession(today as TrainingDay)}
          className="w-full rounded-[24px] font-bold bg-lime text-bg min-h-[64px] text-[18px] flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-[0_0_30px_rgba(200,241,53,0.3)]"
        >
          <Play fill="currentColor" size={20} />
          Engage Protocol
        </button>

        <button
          onClick={() => setShowSkipSheet(true)}
          className="w-full text-center text-muted/50 text-[13px] font-medium py-1 active:text-muted transition-colors"
        >
          Can&apos;t make it today? Log a skip →
        </button>
      </motion.div>
    );
  }

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  // targetSets per exercise for the current week (needed by QuickLogModal)
  const targetSetsMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const ex of exercises) {
      const band = ex.progression.find(p => {
        const [s, e] = p.weeks.split("–").map(Number);
        return week >= s && week <= e;
      }) ?? ex.progression[0];
      m[ex.id] = band?.sets ?? 3;
    }
    return m;
  }, [exercises, week]);

  return (
    <div className="p-5 space-y-5 pb-28">
      {/* PR Toast (fixed, above everything) */}
      <AnimatePresence>
        {visiblePRToast && (
          <PRToast entry={visiblePRToast} onDismiss={() => setVisiblePRToast(null)} />
        )}
      </AnimatePresence>

      {/* Quick-Log Modal */}
      <AnimatePresence>
        {showQuickLog && (
          <QuickLogModal
            exercises={exercises}
            completedSets={activeSession.completedSets}
            targetSets={targetSetsMap}
            onLog={(exId, w, r) => handleCompleteSet(exId, w, r)}
            onClose={() => setShowQuickLog(false)}
          />
        )}
      </AnimatePresence>

      {/* Pain Protocol Modal */}
      <AnimatePresence>
        {painTarget && (
          <PainProtocolModal
            onDismiss={() => setPainTarget(null)}
            protocol={CONSTRAINTS.painProtocol.action}
          />
        )}
      </AnimatePresence>

      {/* Timer & Header */}
      <div className="flex justify-between items-end sticky top-0 bg-bg/80 backdrop-blur-xl py-4 z-40 -mx-5 px-5">
        <div>
          <p className="text-lime text-[11px] font-bold uppercase tracking-[0.2em] mb-1">Live Session</p>
          <h1 className="font-syne text-[28px] font-extrabold capitalize leading-none">
            {today} Day
          </h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="font-syne text-[24px] font-bold text-lime tracking-widest tabular-nums">
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </span>
          {sessionPRs.length > 0 && (
            <div className="flex items-center gap-1 bg-lime/10 border border-lime/20 rounded-full px-2 py-0.5">
              <Trophy size={10} className="text-lime" />
              <span className="text-lime text-[10px] font-bold">{sessionPRs.length} PR{sessionPRs.length > 1 ? "s" : ""}</span>
            </div>
          )}
        </div>
      </div>

      {/* Goggins Idle Prompt */}
      <AnimatePresence>
        {isIdle && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-surface2 border-l-2 border-red px-4 py-3 rounded-r-lg flex items-start gap-3">
              <Flame className="text-red shrink-0 mt-0.5" size={18} />
              <p className="text-[14px] text-muted font-medium italic">
                "Are you done, or are you just comfortable?"
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rest Timer */}
      <AnimatePresence>
        {isResting && (
          <RestTimerCard
            remaining={restState.remaining}
            total={restState.total}
            cue={restState.cue}
            onDismiss={dismissRest}
          />
        )}
      </AnimatePresence>

      {/* Cardio UI — immersive focus card */}
      {isCardio && (() => {
        const cardioTarget = CARDIO_SESSION.weeks.find(w => {
          const [s, e] = w.weeks.split("–").map(Number);
          return week >= s && week <= e;
        }) ?? CARDIO_SESSION.weeks[0];
        const cardioLogged = (activeSession.completedSets["cardio"] ?? []).length > 0;

        return (
          <motion.div layout className="rounded-[28px] border bg-surface border-border overflow-hidden">
            {/* Header */}
            <div className="p-6 pb-4">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-lime text-[11px] font-bold uppercase tracking-[0.18em] mb-1">
                    Week {week} Target
                  </p>
                  <h2 className="font-syne font-extrabold text-[26px] text-text leading-tight">
                    Incline Walk
                  </h2>
                </div>
                {cardioLogged && <CheckCircle2 size={22} className="text-green mt-1" />}
              </div>

              {/* Protocol stats */}
              <div className="flex gap-2 flex-wrap">
                {[
                  { label: "Duration", value: `${cardioTarget.duration} min` },
                  { label: "Incline",  value: cardioTarget.incline },
                  { label: "Speed",    value: cardioTarget.speed },
                ].map(stat => (
                  <div key={stat.label} className="bg-surface2 border border-border rounded-xl px-3 py-2 text-center">
                    <p className="text-lime font-syne font-bold text-[15px]">{stat.value}</p>
                    <p className="text-muted text-[10px] font-bold uppercase tracking-wider mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>

              {cardioTarget.notes && (
                <p className="text-muted/70 text-[12px] leading-relaxed mt-3 italic">
                  {cardioTarget.notes}
                </p>
              )}
            </div>

            {/* Log inputs */}
            {!cardioLogged && (
              <div className="px-6 pb-6 space-y-2.5">
                <div className="flex gap-2">
                  <div className="flex-1 bg-surface2 border border-border rounded-[18px] overflow-hidden h-[68px] flex flex-col items-center justify-center">
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder={cardioTarget.duration.toString()}
                      value={pendingWeight["cardio"] ?? ""}
                      onChange={e => setPendingWeight(p => ({ ...p, cardio: e.target.value }))}
                      className="w-full bg-transparent text-center text-[32px] font-syne font-extrabold text-text outline-none placeholder:text-muted/30 tabular-nums h-[44px]"
                    />
                    <span className="text-muted text-[10px] font-bold uppercase tracking-wider -mt-1">minutes</span>
                  </div>
                  <div className="flex-1 bg-surface2 border border-border rounded-[18px] overflow-hidden h-[68px] flex flex-col items-center justify-center">
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="10"
                      value={pendingReps["cardio"] ?? ""}
                      onChange={e => setPendingReps(p => ({ ...p, cardio: e.target.value }))}
                      className="w-full bg-transparent text-center text-[32px] font-syne font-extrabold text-text outline-none placeholder:text-muted/30 tabular-nums h-[44px]"
                    />
                    <span className="text-muted text-[10px] font-bold uppercase tracking-wider -mt-1">% incline</span>
                  </div>
                </div>
                <button
                  onClick={() => handleCompleteSet("cardio")}
                  disabled={!pendingWeight["cardio"] || !pendingReps["cardio"]}
                  className="w-full h-[64px] rounded-[18px] bg-lime text-bg font-syne font-extrabold text-[20px] flex items-center justify-center gap-3 disabled:opacity-25 disabled:bg-surface2 disabled:text-muted transition-all active:scale-[0.97] shadow-[0_4px_24px_rgba(200,241,53,0.2)]"
                >
                  <Check strokeWidth={3} size={22} />
                  Log Session
                </button>
              </div>
            )}

            {/* Logged state */}
            {cardioLogged && (
              <div className="px-6 pb-6">
                {(activeSession.completedSets["cardio"] ?? []).map((s, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-3 bg-green/10 border border-green/20 rounded-2xl px-4 py-3"
                  >
                    <CheckCircle2 size={16} className="text-green" />
                    <span className="text-green font-syne font-bold text-[16px]">
                      {s.weight} min @ {s.reps}% incline
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        );
      })()}

      {/* Form Sheet */}
      <AnimatePresence>
        {showFormSheet && formSheetEx && (
          <FormSheet ex={formSheetEx} onClose={() => setShowFormSheet(false)} />
        )}
      </AnimatePresence>

      {/* Focus Mode — one exercise at a time */}
      {exercises.length > 0 && (() => {
        const safeIdx  = Math.min(focusedExIndex, exercises.length - 1);
        const ex       = exercises[safeIdx];
        const prog     = getProgressionForWeek(ex, week);
        const doneSets = activeSession.completedSets[ex.id] ?? [];
        const isComplete = doneSets.length >= prog.sets;
        const pain     = activeSession.painLog[ex.id] ?? 0;
        const hasPR    = sessionPRs.some(p => p.exerciseId === ex.id);
        const ghost    = getGhostData(ex.id);
        const pb       = personalBests[ex.id];

        return (
          <div className="space-y-4">
            {/* Progress strip */}
            <div className="flex gap-1.5 px-1">
              {exercises.map((e, i) => {
                const p    = getProgressionForWeek(e, week);
                const done = (activeSession.completedSets[e.id] ?? []).length >= p.sets;
                const active = i === safeIdx;
                return (
                  <button
                    key={e.id}
                    onClick={() => { setFocusedExIndex(i); haptics.light(); }}
                    className={cn(
                      "flex-1 rounded-full transition-all duration-300",
                      done   ? "h-1.5 bg-green" :
                      active ? "h-1.5 bg-lime"  : "h-1 bg-surface2 mt-[1px]"
                    )}
                  />
                );
              })}
            </div>

            {/* Focus card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={ex.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.18 }}
                className={cn(
                  "rounded-[28px] border overflow-hidden transition-colors duration-500",
                  isComplete
                    ? "bg-surface/40 border-green/20"
                    : hasPR
                    ? "bg-surface border-lime/30 shadow-[0_0_20px_rgba(200,241,53,0.07)]"
                    : "bg-surface border-border"
                )}
              >
                {/* Navigation + exercise name */}
                <div className="p-6 pb-3">
                  <div className="flex items-center justify-between mb-5">
                    <button
                      onClick={() => { setFocusedExIndex(i => Math.max(0, i - 1)); haptics.light(); }}
                      disabled={safeIdx === 0}
                      className="w-10 h-10 rounded-full bg-surface2 border border-border flex items-center justify-center text-muted disabled:opacity-30 active:scale-90 transition-transform"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span className="text-muted text-[11px] font-bold uppercase tracking-[0.18em]">
                      {safeIdx + 1} / {exercises.length}
                    </span>
                    <button
                      onClick={() => { setFocusedExIndex(i => Math.min(exercises.length - 1, i + 1)); haptics.light(); }}
                      disabled={safeIdx === exercises.length - 1}
                      className="w-10 h-10 rounded-full bg-surface2 border border-border flex items-center justify-center text-muted disabled:opacity-30 active:scale-90 transition-transform"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h2 className="font-syne font-extrabold text-[26px] text-text leading-tight">
                          {ex.name}
                        </h2>
                        {hasPR    && <Trophy size={16} className="text-lime shrink-0" />}
                        {isComplete && <CheckCircle2 size={16} className="text-green shrink-0" />}
                      </div>
                      {ex.gripNote && (
                        <p className="text-orange text-[12px] font-bold leading-tight">
                          {ex.gripNote.split("—")[0].trim()}
                        </p>
                      )}
                      {(ghost || pb) && (
                        <div className="flex flex-wrap gap-3 mt-2">
                          {ghost && (
                            <p className="text-muted text-[12px] font-medium">
                              Last: {ghost.slice(0, 2).map(g => `${g.weight}kg×${g.reps}`).join(", ")}
                            </p>
                          )}
                          {pb && (
                            <p className="text-lime/70 text-[12px] font-medium">
                              PB: {pb.weight}kg×{pb.reps}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Form button */}
                    <button
                      onClick={() => { setFormSheetEx(ex); setShowFormSheet(true); haptics.light(); }}
                      className="shrink-0 flex items-center gap-1.5 bg-surface2 border border-border rounded-xl px-3 py-2.5 active:scale-95 transition-transform mt-1"
                    >
                      <BookOpen size={13} className="text-lime" />
                      <span className="text-text font-bold text-[12px]">Form</span>
                    </button>
                  </div>
                </div>

                {/* Set counter */}
                <div className="px-6 pb-1 flex items-baseline gap-1.5">
                  <span className="font-syne font-extrabold text-[64px] text-lime leading-none tabular-nums">
                    {doneSets.length}
                  </span>
                  <span className="font-syne font-bold text-[32px] text-muted leading-none">
                    /{prog.sets}
                  </span>
                  <div className="ml-auto text-right self-center">
                    <p className="text-text font-bold text-[15px]">{prog.reps} reps</p>
                    {prog.tempo && (
                      <p className="text-muted/60 text-[11px] font-mono">{prog.tempo}</p>
                    )}
                  </div>
                </div>

                {/* Big steppers + Log button */}
                {!isComplete && (
                  <div className="px-6 pb-5 pt-3 space-y-2.5">
                    {/* Weight */}
                    <div className="flex items-center bg-surface2 border border-border rounded-[20px] overflow-hidden h-[72px]">
                      <button
                        onClick={() => handleStepper(ex.id, "weight", -2.5)}
                        className="w-[60px] h-full text-[30px] font-bold text-muted flex items-center justify-center active:bg-surface active:text-text transition-colors shrink-0"
                      >−</button>
                      <input
                        type="number"
                        inputMode="decimal"
                        value={pendingWeight[ex.id] ?? ""}
                        onChange={e => setPendingWeight(p => ({ ...p, [ex.id]: e.target.value }))}
                        placeholder="—"
                        className="flex-1 bg-transparent text-center text-[38px] font-syne font-extrabold text-text outline-none placeholder:text-muted/40 tabular-nums h-full"
                      />
                      <span className="text-muted text-[12px] font-bold w-8 text-center shrink-0">kg</span>
                      <button
                        onClick={() => handleStepper(ex.id, "weight", 2.5)}
                        className="w-[60px] h-full text-[30px] font-bold text-muted flex items-center justify-center active:bg-surface active:text-text transition-colors shrink-0"
                      >+</button>
                    </div>

                    {/* Reps */}
                    <div className="flex items-center bg-surface2 border border-border rounded-[20px] overflow-hidden h-[72px]">
                      <button
                        onClick={() => handleStepper(ex.id, "reps", -1)}
                        className="w-[60px] h-full text-[30px] font-bold text-muted flex items-center justify-center active:bg-surface active:text-text transition-colors shrink-0"
                      >−</button>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={pendingReps[ex.id] ?? ""}
                        onChange={e => setPendingReps(p => ({ ...p, [ex.id]: e.target.value }))}
                        placeholder="—"
                        className="flex-1 bg-transparent text-center text-[38px] font-syne font-extrabold text-text outline-none placeholder:text-muted/40 tabular-nums h-full"
                      />
                      <span className="text-muted text-[12px] font-bold w-8 text-center shrink-0">reps</span>
                      <button
                        onClick={() => handleStepper(ex.id, "reps", 1)}
                        className="w-[60px] h-full text-[30px] font-bold text-muted flex items-center justify-center active:bg-surface active:text-text transition-colors shrink-0"
                      >+</button>
                    </div>

                    {/* Log CTA */}
                    <button
                      onClick={() => handleCompleteSet(ex.id)}
                      disabled={!pendingWeight[ex.id] || !pendingReps[ex.id]}
                      className="w-full h-[68px] rounded-[20px] bg-lime text-bg font-syne font-extrabold text-[22px] flex items-center justify-center gap-3 disabled:opacity-25 disabled:bg-surface2 disabled:text-muted transition-all active:scale-[0.97] shadow-[0_4px_24px_rgba(200,241,53,0.25)]"
                    >
                      <Check strokeWidth={3} size={24} />
                      Log Set {doneSets.length + 1}
                    </button>
                  </div>
                )}

                {/* Completed set chips */}
                {doneSets.length > 0 && (
                  <div className="px-6 pb-4 flex flex-wrap gap-2">
                    {doneSets.map((s, i) => {
                      const isPR = sessionPRs.some(
                        p => p.exerciseId === ex.id && p.weight === s.weight && p.reps === s.reps
                      );
                      return (
                        <motion.div
                          key={i}
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className={cn(
                            "flex items-center gap-1.5 rounded-xl px-3 py-2",
                            isPR ? "bg-lime/10 border border-lime/30" : "bg-green/10 border border-green/20"
                          )}
                        >
                          {isPR
                            ? <Trophy size={12} className="text-lime" />
                            : <CheckCircle2 size={13} className="text-green" />
                          }
                          <span className={cn("font-bold text-[14px]", isPR ? "text-lime" : "text-green")}>
                            {s.weight}kg × {s.reps}
                          </span>
                          {isPR && <span className="text-lime/70 text-[11px] font-bold">PR</span>}
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* Next exercise prompt when this one is done */}
                {isComplete && safeIdx < exercises.length - 1 && (
                  <div className="px-6 pb-5">
                    <button
                      onClick={() => { setFocusedExIndex(i => i + 1); haptics.light(); }}
                      className="w-full h-[52px] rounded-[18px] border border-border/60 text-muted font-bold text-[15px] flex items-center justify-center gap-2 active:bg-surface2 transition-colors"
                    >
                      Next exercise <ChevronRight size={16} />
                    </button>
                  </div>
                )}

                {/* Pain — collapsible */}
                <div className="px-6 pb-6 border-t border-border/40 pt-4">
                  {!expandedPain[ex.id] && pain === 0 ? (
                    <button
                      onClick={() => setExpandedPain(p => ({ ...p, [ex.id]: true }))}
                      className="text-muted/50 text-[12px] font-medium flex items-center gap-1.5 active:text-muted transition-colors"
                    >
                      <ShieldAlert size={13} />
                      Felt something?
                    </button>
                  ) : (
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <p className="text-muted text-[11px] font-bold uppercase tracking-wider">Pain</p>
                        <div className={cn(
                          "px-2 py-0.5 rounded text-[11px] font-bold",
                          pain > 3 ? "bg-red/20 text-red" : pain > 0 ? "bg-orange/20 text-orange" : "bg-surface2 text-muted"
                        )}>
                          {pain}/10
                        </div>
                      </div>
                      <div className="relative h-2 rounded-full bg-surface2">
                        <div
                          className="absolute top-0 left-0 h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${(pain / 10) * 100}%`,
                            backgroundColor: pain > 3 ? "var(--red)" : pain > 0 ? "var(--orange)" : "var(--lime)",
                          }}
                        />
                        <input
                          type="range"
                          min={0}
                          max={10}
                          value={pain}
                          onChange={e => handlePainLog(ex.id, parseInt(e.target.value))}
                          className="absolute inset-0 w-full opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        );
      })()}

      {/* Quick-Log FAB */}
      {!isCardio && (
        <button
          onClick={() => { setShowQuickLog(true); haptics.light(); }}
          className="fixed bottom-[calc(64px+env(safe-area-inset-bottom)+88px)] right-5 z-40 w-14 h-14 rounded-full bg-lime text-bg flex items-center justify-center shadow-[0_4px_20px_rgba(200,241,53,0.4)] active:scale-90 transition-transform"
          aria-label="Quick log set"
        >
          <Zap fill="currentColor" size={22} />
        </button>
      )}

      {/* Sticky Terminate Button */}
      <div className="fixed bottom-[calc(64px+env(safe-area-inset-bottom)+16px)] left-1/2 -translate-x-1/2 w-[calc(100%-40px)] max-w-[390px] z-40">
        <AnimatePresence mode="wait">
          {showTerminateConfirm ? (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="flex gap-2"
            >
              <button
                onClick={() => setShowTerminateConfirm(false)}
                className="flex-1 rounded-2xl font-bold bg-surface2 border border-border text-muted min-h-[56px] text-[15px] flex items-center justify-center transition-colors"
              >
                Abort
              </button>
              <button
                onClick={confirmTerminate}
                className="flex-1 rounded-2xl font-bold bg-red text-white min-h-[56px] text-[15px] flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-[0_0_20px_rgba(255,0,0,0.3)]"
              >
                <Square fill="currentColor" size={14} />
                Confirm
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="terminate"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              onClick={handleTerminate}
              className="w-full rounded-2xl font-bold bg-surface2 border border-border backdrop-blur-md text-muted min-h-[56px] text-[15px] flex items-center justify-center gap-2 hover:bg-surface hover:text-text transition-colors shadow-lg"
            >
              <Square fill="currentColor" size={14} />
              Terminate Session
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
