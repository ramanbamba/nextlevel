"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { getProgramDay } from "@/lib/getProgramDay";
import { getCurrentWeek, getPhase, PHASE_LABELS } from "@/lib/getWeekPhase";
import { useAppStore } from "@/store/useAppStore";
import { formatDate } from "@/lib/formatters";
import { readinessLabel, coachMessage } from "@/lib/readinessScore";
import { calcShowUpStreak, calcSessionsThisWeek } from "@/lib/streaks";
import { getSundayLetter } from "@/lib/coachVoice";
import { scheduleNotificationsForToday, requestPermission } from "@/lib/notifications";
import { ArrowRight, Activity, Zap, Droplets, BookOpen, Flame, Clock, Flame as Fire, Mail, X, Star, Anchor } from "lucide-react";
import { STRETCH_SEQUENCES, estimateSequenceDuration } from "@/data/stretches/sequences";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { getLatestTitle, PHASE_CHAPTERS } from "@/lib/identityEngine";
import CheckInModal from "./CheckInModal";

const DAY_LABELS: Record<string, string> = {
  push: "Push Day",
  pull: "Pull Day",
  legs: "Legs Day",
  cardio: "Cardio",
  rest: "Rest Day",
};

const DAY_COLORS: Record<string, string> = {
  push: "text-lime border-lime/30 shadow-[0_0_15px_rgba(200,241,53,0.1)]",
  pull: "text-blue border-blue/30 shadow-[0_0_15px_rgba(74,158,255,0.1)]",
  legs: "text-orange border-orange/30 shadow-[0_0_15px_rgba(240,112,48,0.1)]",
  cardio: "text-green border-green/30 shadow-[0_0_15px_rgba(62,207,106,0.1)]",
  rest: "text-muted border-border shadow-none",
};

const DAY_BG_COLORS: Record<string, string> = {
  push: "bg-lime text-bg",
  pull: "bg-blue text-white",
  legs: "bg-orange text-white",
  cardio: "bg-green text-bg",
  rest: "bg-surface2 text-muted cursor-not-allowed",
};

function getTimedSupplement(): { name: string; dose: string } | null {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 8)  return { name: "Creatine Monohydrate",       dose: "5g" };
  if (hour >= 8 && hour < 10) return { name: "Omega-3 Fish Oil",            dose: "3–4g EPA/DHA" };
  if (hour >= 10 && hour < 12) return { name: "Hydrolysed Collagen + Vit C", dose: "10–15g + 500mg" };
  if (hour >= 21)              return { name: "Magnesium Glycinate",         dose: "300–400mg" };
  return null;
}

export default function TodayView() {
  const {
    rehabChecked, resetRehabIfNewDay,
    programStartDate, stretchDoneToday,
    checkInHistory, getTodayCheckIn,
    sessionHistory,
    sundayLetterDismissedDate, dismissSundayLetter,
    whyAnchor,
    dismissedPhaseCard, dismissPhaseCard,
  } = useAppStore();

  const [showCheckIn, setShowCheckIn] = useState(false);

  useEffect(() => { resetRehabIfNewDay(); }, [resetRehabIfNewDay]);

  // Schedule daily notifications once on mount (fires while app is open)
  useEffect(() => {
    requestPermission().then(granted => {
      if (granted) scheduleNotificationsForToday(day !== "rest");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const today       = new Date();
  const todayStr    = today.toISOString().slice(0, 10);
  const day         = getProgramDay(programStartDate, today);
  const week        = getCurrentWeek(programStartDate, today);
  const phase       = getPhase(week);
  const timedSupp   = getTimedSupplement();
  const rehabDone   = Object.keys(rehabChecked).length >= 5;
  const preStretchDone  = stretchDoneToday["pre"]  === todayStr;
  const postStretchDone = stretchDoneToday["post"] === todayStr;
  const isTrainingDay   = day !== "rest";
  const hour            = today.getHours();
  const isCollagenWindow = isTrainingDay && hour >= 9 && hour < 11;
  const preIds  = STRETCH_SEQUENCES[day]?.pre  ?? [];
  const postIds = STRETCH_SEQUENCES[day]?.post ?? [];

  const todayCheckIn   = getTodayCheckIn();
  const showUpStreak   = calcShowUpStreak(checkInHistory);
  const sessionsThisWk = calcSessionsThisWeek(sessionHistory, programStartDate);

  // Sunday Letter — show on Sundays (day 0) if not dismissed today
  const isSunday     = today.getDay() === 0;
  const letterShown  = sundayLetterDismissedDate === todayStr;
  const showLetter   = isSunday && !letterShown && !!programStartDate;
  const sundayLetter = showLetter
    ? getSundayLetter(week, programStartDate, sessionHistory, checkInHistory)
    : null;

  const rl  = todayCheckIn ? readinessLabel(todayCheckIn.readinessScore) : null;
  const msg = todayCheckIn
    ? coachMessage(todayCheckIn.readinessScore, todayCheckIn.wristPain, todayCheckIn.legPain)
    : null;

  // Phase chapter card — show when entering a new phase (weeks 3, 5, 7)
  const phaseTransitionWeeks = [3, 5, 7] as const;
  const isPhaseTransitionWeek = phaseTransitionWeeks.includes(week as 3 | 5 | 7);
  const phaseChapter = isPhaseTransitionWeek ? PHASE_CHAPTERS[phase] : null;
  const showPhaseCard = !!phaseChapter && dismissedPhaseCard !== phase;

  // Identity title — most recently unlocked milestone
  const identityTitle = getLatestTitle(sessionHistory, checkInHistory);

  // Why anchor — surface when readiness is low
  const showWhyAnchor = !!whyAnchor && !!todayCheckIn && todayCheckIn.readinessScore < 55;

  return (
    <>
      <div className="p-5 space-y-5 animate-slide-up pb-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="pt-4"
        >
          <p className="text-muted text-[13px] font-medium tracking-wide uppercase mb-1">
            {formatDate(today)}
          </p>
          <h1 className="font-syne text-[32px] font-extrabold leading-[1.1] tracking-tight text-text">
            Good{today.getHours() < 12 ? " morning" : today.getHours() < 18 ? " afternoon" : " evening"},<br/>
            <span className="text-lime">the athlete.</span>
          </h1>
        </motion.div>

        {/* ── Sunday Letter ────────────────────────────────────────── */}
        <AnimatePresence>
          {sundayLetter && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-[24px] bg-surface border border-lime/25 overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <div className="flex items-center gap-2">
                  <Mail size={15} className="text-lime" />
                  <p className="text-lime text-[11px] font-bold uppercase tracking-[0.15em]">
                    Sunday Letter · Week {week}
                  </p>
                </div>
                <button
                  onClick={dismissSundayLetter}
                  className="p-1 rounded-full text-muted active:scale-90 transition-transform"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="px-5 pb-5 space-y-3">
                {sundayLetter.split("\n\n").map((para, i) => (
                  <p key={i} className="text-muted text-[13px] leading-relaxed">
                    {para}
                  </p>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Phase chapter card ───────────────────────────────────── */}
        <AnimatePresence>
          {showPhaseCard && phaseChapter && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-[24px] bg-surface border border-lime/30 overflow-hidden shadow-[0_0_20px_rgba(200,241,53,0.06)]"
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-2">
                <div className="flex items-center gap-2">
                  <Star size={14} className="text-lime" />
                  <p className="text-lime text-[11px] font-bold uppercase tracking-[0.15em]">
                    New Chapter
                  </p>
                </div>
                <button
                  onClick={() => dismissPhaseCard(phase)}
                  className="p-1 rounded-full text-muted active:scale-90 transition-transform"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="px-5 pb-5">
                <p className="font-syne font-extrabold text-[22px] text-text leading-tight mb-0.5">
                  {phaseChapter.title}
                </p>
                <p className="text-lime text-[13px] font-bold mb-3">{phaseChapter.subtitle}</p>
                <p className="text-muted text-[13px] leading-relaxed">{phaseChapter.body}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Readiness / Check-In card ─────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, delay: 0.05 }}
        >
          {todayCheckIn ? (
            /* Checked in — show score */
            <div className={cn("rounded-[24px] p-5 border bg-surface relative overflow-hidden", rl!.ring)}>
              <div className="absolute top-0 right-0 w-40 h-40 bg-current opacity-[0.03] blur-[60px] rounded-full pointer-events-none -mr-12 -mt-12" />
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em] mb-1">Readiness</p>
                    <div className="flex items-baseline gap-2">
                      <span className={cn("font-syne text-[48px] font-extrabold leading-none", rl!.color)}>
                        {todayCheckIn.readinessScore}
                      </span>
                      <span className={cn("font-syne font-bold text-[18px]", rl!.color)}>{rl!.label}</span>
                    </div>
                  </div>
                  {/* Streak pills + identity badge */}
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-1.5 bg-surface2 rounded-full px-3 py-1.5 border border-border">
                      <Fire size={12} className="text-orange" />
                      <span className="font-bold text-[12px] text-text">{showUpStreak}d</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-surface2 rounded-full px-3 py-1.5 border border-border">
                      <Zap size={12} className="text-lime" />
                      <span className="font-bold text-[12px] text-text">{sessionsThisWk} this wk</span>
                    </div>
                    {identityTitle && (
                      <div className="flex items-center gap-1.5 bg-lime/10 border border-lime/25 rounded-full px-3 py-1.5">
                        <Star size={10} className="text-lime" />
                        <span className="font-bold text-[11px] text-lime">{identityTitle.title}</span>
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-muted text-[13px] leading-relaxed">{msg}</p>
              </div>
            </div>
          ) : (
            /* Not checked in yet */
            <button
              onClick={() => setShowCheckIn(true)}
              className="w-full rounded-[24px] p-5 border border-dashed border-lime/40 bg-surface text-left active:scale-[0.98] transition-transform group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em] mb-1">Morning Check-In</p>
                  <p className="font-syne font-extrabold text-[20px] text-text">How are you today?</p>
                  <p className="text-muted text-[13px] mt-1">60 seconds · unlocks readiness score</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-lime/10 border border-lime/30 flex items-center justify-center group-active:scale-95 transition-transform flex-shrink-0">
                  <ArrowRight size={18} className="text-lime" />
                </div>
              </div>
            </button>
          )}
        </motion.div>

        {/* ── Why anchor — surfaces on low-readiness days ──────────── */}
        <AnimatePresence>
          {showWhyAnchor && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-[20px] bg-surface border border-border px-5 py-4 flex items-start gap-3"
            >
              <Anchor size={16} className="text-muted shrink-0 mt-0.5" />
              <div>
                <p className="text-muted text-[10px] font-bold uppercase tracking-[0.15em] mb-1">
                  Why you&apos;re here
                </p>
                <p className="text-text text-[14px] leading-relaxed font-medium italic">
                  &ldquo;{whyAnchor}&rdquo;
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Today's training ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.12 }}
          className={cn(
            "rounded-[24px] p-6 border relative overflow-hidden bg-surface",
            DAY_COLORS[day]
          )}
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-current opacity-5 blur-[50px] rounded-full pointer-events-none -mr-10 -mt-10" />
          <div className="relative z-10">
            <div className="flex justify-between items-center mb-1">
              <p className="text-muted text-[11px] font-bold uppercase tracking-[0.15em]">Mission</p>
              <Zap size={14} className="text-current opacity-70" />
            </div>
            <p className="font-syne text-[36px] font-bold tracking-tight text-current mb-2 leading-none">
              {DAY_LABELS[day]}
            </p>
            <p className="text-muted text-[14px] font-medium mb-6">
              Week {week} <span className="mx-1 opacity-50">/</span> Phase {phase} <span className="mx-1 opacity-50">—</span> {PHASE_LABELS[phase]}
            </p>

            {day !== "rest" ? (
              <Link
                href="/session"
                className={cn(
                  "flex items-center justify-between rounded-2xl font-bold px-6 py-4 transition-transform active:scale-95 group",
                  DAY_BG_COLORS[day]
                )}
              >
                <span className="text-[16px] tracking-wide">Initiate Session</span>
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <div className="bg-surface2 rounded-2xl px-6 py-4 border border-border">
                <p className="text-muted text-[14px] leading-relaxed">
                  Rest and recover. Growth happens outside the gym.
                </p>
              </div>
            )}
          </div>
        </motion.div>

        {/* ── Program Progress ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="space-y-3"
        >
          <div className="flex justify-between items-end">
            <p className="text-text font-syne font-bold text-[18px]">Progression</p>
            <p className="text-lime font-bold text-[14px]">Wk {week}/8</p>
          </div>
          <div className="flex gap-1.5 bg-surface p-2 rounded-2xl border border-border">
            {Array.from({ length: 8 }).map((_, i) => {
              const isCompleted = i < week - 1;
              const isCurrent   = i === week - 1;
              return (
                <div
                  key={i}
                  className={cn(
                    "flex-1 rounded-full h-[6px] transition-all duration-500",
                    isCompleted ? "bg-lime" : isCurrent ? "bg-lime animate-pulse" : "bg-surface2"
                  )}
                />
              );
            })}
          </div>
        </motion.div>

        {/* ── Quick tiles (rehab + supplement) ─────────────────────── */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.28 }}
          >
            <Link
              href="/morning"
              className={cn(
                "block rounded-[20px] p-5 border transition-all active:scale-95 h-full",
                rehabDone ? "bg-surface border-green/30" : "bg-surface border-border"
              )}
            >
              <Activity size={20} className={cn("mb-3", rehabDone ? "text-green" : "text-orange")} />
              <p className="text-muted text-[11px] font-bold uppercase tracking-[0.1em] mb-1">Rehab</p>
              <p className={cn("font-semibold text-[15px]", rehabDone ? "text-green" : "text-text")}>
                {rehabDone ? "Completed" : "Action Req."}
              </p>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.32 }}
            className={cn(
              "rounded-[20px] p-5 border h-full flex flex-col justify-center",
              isCollagenWindow
                ? "bg-surface border-lime/40 shadow-[0_0_12px_rgba(200,241,53,0.12)]"
                : timedSupp
                ? "bg-surface border-blue/30"
                : "bg-surface2 border-border opacity-60"
            )}
          >
            {timedSupp ? (
              <>
                {isCollagenWindow ? (
                  <Zap size={20} className="mb-3 text-lime animate-pulse" />
                ) : (
                  <Droplets size={20} className="mb-3 text-blue" />
                )}
                <p className="text-muted text-[11px] font-bold uppercase tracking-[0.1em] mb-1">Protocol</p>
                <p className={cn("font-bold text-[14px] leading-tight mb-1", isCollagenWindow ? "text-lime" : "text-blue")}>
                  {isCollagenWindow ? "Collagen + Vit C" : timedSupp.name}
                </p>
                <p className="text-muted text-[12px]">
                  {isCollagenWindow ? "Take now — 45 min before training" : timedSupp.dose}
                </p>
              </>
            ) : (
              <>
                <Clock size={20} className="mb-3 text-muted" />
                <p className="text-muted text-[11px] font-bold uppercase tracking-[0.1em] mb-1">Protocol</p>
                <p className="text-muted text-[14px] font-medium leading-tight">No supplements scheduled.</p>
              </>
            )}
          </motion.div>
        </div>

        {/* ── Stretch reminders ─────────────────────────────────────── */}
        {((isTrainingDay && preIds.length > 0) || postIds.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.38 }}
            className="space-y-2"
          >
            <p className="text-muted text-[11px] font-bold uppercase tracking-widest">Mobility</p>
            {isTrainingDay && preIds.length > 0 && (
              <Link
                href={preStretchDone ? "#" : "/stretch/pre"}
                className={cn(
                  "flex items-center justify-between rounded-[20px] p-4 border transition-all",
                  preStretchDone ? "bg-surface border-border opacity-50" : "bg-surface border-orange/30"
                )}
              >
                <div className="flex items-center gap-3">
                  <Flame size={18} className={preStretchDone ? "text-muted" : "text-orange"} />
                  <div>
                    <p className={cn("font-semibold text-[14px]", preStretchDone ? "text-muted line-through" : "text-text")}>
                      Pre-Workout Warm-Up
                    </p>
                    <p className="text-muted text-[12px]">{preIds.length} movements · ~{estimateSequenceDuration(preIds)} min</p>
                  </div>
                </div>
                {!preStretchDone && <ArrowRight size={16} className="text-muted" />}
                {preStretchDone  && <span className="text-green text-sm">✓</span>}
              </Link>
            )}
            {postIds.length > 0 && (
              <Link
                href={postStretchDone ? "#" : (day === "rest" ? "/stretch/standalone" : "/stretch/post")}
                className={cn(
                  "flex items-center justify-between rounded-[20px] p-4 border transition-all",
                  postStretchDone ? "bg-surface border-border opacity-50" : "bg-surface border-blue/30"
                )}
              >
                <div className="flex items-center gap-3">
                  <Flame size={18} className={postStretchDone ? "text-muted" : "text-blue"} />
                  <div>
                    <p className={cn("font-semibold text-[14px]", postStretchDone ? "text-muted line-through" : "text-text")}>
                      {day === "rest" ? "Full Mobility Session" : "Post-Workout Cool-Down"}
                    </p>
                    <p className="text-muted text-[12px]">{postIds.length} movements · ~{estimateSequenceDuration(postIds)} min</p>
                  </div>
                </div>
                {!postStretchDone && <ArrowRight size={16} className="text-muted" />}
                {postStretchDone  && <span className="text-green text-sm">✓</span>}
              </Link>
            )}
          </motion.div>
        )}

        {/* ── Quick links ───────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.44 }}
          className="grid grid-cols-2 gap-3 pt-2"
        >
          <Link
            href="/rules"
            className="rounded-[16px] flex items-center justify-center gap-2 bg-surface2 border border-border min-h-[56px] text-muted hover:text-text hover:border-muted/50 transition-colors"
          >
            <BookOpen size={16} />
            <span className="font-semibold text-[14px]">Directives</span>
          </Link>
          <Link
            href="/supplements"
            className="rounded-[16px] flex items-center justify-center gap-2 bg-surface2 border border-border min-h-[56px] text-muted hover:text-text hover:border-muted/50 transition-colors"
          >
            <Droplets size={16} />
            <span className="font-semibold text-[14px]">Stack</span>
          </Link>
        </motion.div>
      </div>

      {/* Check-In modal (portal-like, above everything) */}
      <AnimatePresence>
        {showCheckIn && (
          <CheckInModal onClose={() => setShowCheckIn(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
