"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { PUSH_EXERCISES } from "@/data/pushExercises";
import { PULL_EXERCISES } from "@/data/pullExercises";
import { LEGS_EXERCISES } from "@/data/legsExercises";
import { CARDIO_SESSION } from "@/data/cardio";
import { getCurrentWeek, getPhase, PHASE_LABELS } from "@/lib/getWeekPhase";
import { getProgramDay } from "@/lib/getProgramDay";
import { Exercise } from "@/data/types";
import { useAppStore } from "@/store/useAppStore";

type DayTab = "push" | "pull" | "legs" | "cardio";

const TABS: { id: DayTab; label: string }[] = [
  { id: "push", label: "Push" },
  { id: "pull", label: "Pull" },
  { id: "legs", label: "Legs" },
  { id: "cardio", label: "Cardio" },
];

const EXERCISES_BY_DAY: Record<DayTab, Exercise[] | null> = {
  push: PUSH_EXERCISES,
  pull: PULL_EXERCISES,
  legs: LEGS_EXERCISES,
  cardio: null,
};

// Phase groupings for the 8-week arc
const PHASES = [
  { phase: 1, weeks: [1, 2], label: "Reactivation" },
  { phase: 2, weeks: [3, 4], label: "Volume" },
  { phase: 3, weeks: [5, 6], label: "Strength" },
  { phase: 4, weeks: [7, 8], label: "Peak" },
];

const PHASE_COLORS: Record<number, string> = {
  1: "#4a9eff",
  2: "#c8f135",
  3: "#f07030",
  4: "#e84040",
};

function getProgressionForWeek(exercise: Exercise, week: number) {
  const band = exercise.progression.find((p) => {
    const [start, end] = p.weeks.split("–").map(Number);
    return week >= start && week <= end;
  });
  return band ?? exercise.progression[0];
}

export default function ProgramView() {
  const { programStartDate } = useAppStore();
  const currentWeek = getCurrentWeek(programStartDate);
  const todayDay = getProgramDay(programStartDate);

  // selectedWeek is what's being browsed; defaults to current week
  const [selectedWeek, setSelectedWeek] = useState(currentWeek);

  const todayTab: DayTab | null =
    todayDay === "push" || todayDay === "pull" || todayDay === "legs" || todayDay === "cardio"
      ? todayDay
      : null;

  const [activeTab, setActiveTab] = useState<DayTab>(todayTab ?? "push");
  const phase = getPhase(selectedWeek);
  const exercises = EXERCISES_BY_DAY[activeTab];
  const isCurrentWeek = selectedWeek === currentWeek;

  return (
    <div className="p-4 pb-28 space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="pt-3">
        <p className="text-[13px] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--lime)" }}>
          8-Week Programme
        </p>
        <h1 style={{ fontFamily: "var(--font-syne)", fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>
          {isCurrentWeek ? "Where You Are" : `Week ${selectedWeek} Preview`}
        </h1>
      </motion.div>

      {/* 8-Week Arc */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04 }}
        className="rounded-[20px] p-4 space-y-3"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      >
        {PHASES.map(({ phase: ph, weeks, label }) => {
          const phaseColor = PHASE_COLORS[ph];
          return (
            <div key={ph}>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] mb-2" style={{ color: phaseColor }}>
                Phase {ph} — {label}
              </p>
              <div className="flex gap-2">
                {weeks.map((w) => {
                  const isPast = w < currentWeek;
                  const isCurrent = w === currentWeek;
                  const isSelected = w === selectedWeek;

                  return (
                    <button
                      key={w}
                      onClick={() => setSelectedWeek(w)}
                      className="flex-1 rounded-[12px] py-2.5 flex flex-col items-center gap-0.5 transition-all active:scale-95"
                      style={{
                        background: isSelected
                          ? phaseColor
                          : isPast
                          ? "var(--surface2)"
                          : "var(--surface2)",
                        border: isCurrent && !isSelected
                          ? `1.5px solid ${phaseColor}`
                          : isSelected
                          ? `1.5px solid ${phaseColor}`
                          : "1.5px solid var(--border)",
                        opacity: !isPast && !isCurrent && !isSelected ? 0.5 : 1,
                      }}
                    >
                      <span
                        className="text-[13px] font-extrabold"
                        style={{ color: isSelected ? "#0c0c0b" : isCurrent ? phaseColor : isPast ? "var(--muted)" : "var(--muted)" }}
                      >
                        W{w}
                      </span>
                      {isCurrent && (
                        <span
                          className="text-[9px] font-bold uppercase tracking-wider leading-none"
                          style={{ color: isSelected ? "#0c0c0b" : phaseColor }}
                        >
                          now
                        </span>
                      )}
                      {isPast && !isCurrent && (
                        <span className="text-[9px] leading-none" style={{ color: "var(--muted)" }}>✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </motion.div>

      {/* Phase label for selected week */}
      <motion.div
        key={selectedWeek}
        initial={{ opacity: 0, x: 6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.18 }}
        className="flex items-center justify-between"
      >
        <div>
          <p className="font-bold text-[17px]" style={{ color: "var(--text)" }}>
            Week {selectedWeek} · Phase {phase}
          </p>
          <p className="text-[13px]" style={{ color: "var(--muted)" }}>
            {PHASE_LABELS[phase]} — {phase === 1 ? "low load, high form" : phase === 2 ? "volume increase" : phase === 3 ? "heavier loads, lower reps" : "PR attempts"}
          </p>
        </div>
        {isCurrentWeek && (
          <span
            className="text-[11px] font-bold px-3 py-1 rounded-full"
            style={{ background: "var(--lime)", color: "#0c0c0b" }}
          >
            This week
          </span>
        )}
      </motion.div>

      {/* Day tabs */}
      <div className="flex gap-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const isToday = tab.id === todayTab && isCurrentWeek;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 rounded-xl py-2 text-sm font-semibold relative flex flex-col items-center gap-0.5"
              style={{
                background: isActive ? "var(--lime)" : "var(--surface2)",
                color: isActive ? "#0c0c0b" : "var(--muted)",
                border: "1px solid var(--border)",
                minHeight: 44,
              }}
            >
              {tab.label}
              {isToday && (
                <span
                  className="text-[8px] font-extrabold uppercase tracking-wider leading-none"
                  style={{ color: isActive ? "#0c0c0b" : "var(--lime)" }}
                >
                  today
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Exercise list */}
      <motion.div
        key={`${selectedWeek}-${activeTab}`}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
      >
        {exercises ? (
          <div className="space-y-2">
            {exercises.map((ex, i) => {
              const prog = getProgressionForWeek(ex, selectedWeek);
              return (
                <motion.div
                  key={ex.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Link
                    href={`/exercise/${ex.id}`}
                    className="rounded-[18px] p-4 flex items-start justify-between"
                    style={{ background: "var(--surface)", border: "1px solid var(--border)", display: "flex" }}
                  >
                    <div className="flex-1 min-w-0">
                      <p style={{ fontWeight: 700, fontSize: 15 }}>{ex.name}</p>
                      <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 2 }}>{ex.equipment}</p>
                      {ex.gripNote && (
                        <p style={{ color: "var(--orange)", fontSize: 11, marginTop: 3, fontWeight: 600 }}>{ex.gripNote}</p>
                      )}
                      {prog.notes && (
                        <p style={{ color: "var(--muted)", fontSize: 11, marginTop: 3, fontStyle: "italic" }}>{prog.notes}</p>
                      )}
                    </div>
                    <div className="text-right ml-3 shrink-0">
                      <p style={{ color: "var(--lime)", fontWeight: 800, fontSize: 16 }}>
                        {prog.sets}×{prog.reps}
                      </p>
                      {prog.tempo && (
                        <p style={{ color: "var(--muted)", fontSize: 11, marginTop: 2 }}>{prog.tempo}</p>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        ) : (
          /* Cardio */
          <div className="space-y-3">
            {CARDIO_SESSION.weeks.map((w) => {
              const [start, end] = w.weeks.split("–").map(Number);
              const active = selectedWeek >= start && selectedWeek <= end;
              const isCurrent = currentWeek >= start && currentWeek <= end && isCurrentWeek;
              return (
                <div
                  key={w.weeks}
                  className="rounded-[18px] p-4"
                  style={{
                    background: active ? "var(--surface2)" : "var(--surface)",
                    border: `1px solid ${active ? "var(--lime)" : "var(--border)"}`,
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <p style={{ color: active ? "var(--lime)" : "var(--muted)", fontSize: 12, fontWeight: 700 }}>
                      Weeks {w.weeks}
                    </p>
                    {isCurrent && (
                      <span
                        className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider"
                        style={{ background: "var(--lime)", color: "#0c0c0b" }}
                      >
                        now
                      </span>
                    )}
                  </div>
                  <p style={{ fontWeight: 600, fontSize: 15 }}>
                    {w.duration} min · {w.incline} incline · {w.speed}
                  </p>
                  <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 2 }}>{w.notes}</p>
                </div>
              );
            })}
            <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6 }}>{CARDIO_SESSION.coachNote}</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
