"use client";

import Link from "next/link";
import { useAppStore } from "@/store/useAppStore";
import { getProgramDay } from "@/lib/getProgramDay";
import { getCurrentWeek } from "@/lib/getWeekPhase";
import { getStretchingEmphasis } from "@/lib/getStretchingEmphasis";
import { STRETCH_SEQUENCES, estimateSequenceDuration } from "@/data/stretches/sequences";
import { TrainingDay } from "@/data/types";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Flame, Wind, Dumbbell } from "lucide-react";

export default function StretchHub() {
  const { programStartDate, stretchDoneToday } = useAppStore();
  const today = new Date().toISOString().slice(0, 10);

  const day = getProgramDay(programStartDate) as TrainingDay;
  const week = getCurrentWeek(programStartDate);
  const emphasis = getStretchingEmphasis(week);
  const isRestDay = day === "rest";

  const preIds = STRETCH_SEQUENCES[day].pre;
  const postIds = STRETCH_SEQUENCES[day].post;

  const preDone = stretchDoneToday["pre"] === today;
  const postDone = stretchDoneToday["post"] === today;
  const standaloneDone = stretchDoneToday["standalone"] === today;

  const cards = isRestDay
    ? [
        {
          href: "/stretch/standalone",
          label: "Full Mobility Session",
          sub: `${postIds.length} movements · ~${estimateSequenceDuration(postIds)} min`,
          icon: <Wind size={28} className="text-lime" />,
          done: standaloneDone,
          bg: "border-lime/30",
        },
      ]
    : [
        {
          href: "/stretch/pre",
          label: "Pre-Workout Warm-Up",
          sub: `${preIds.length} movements · ~${estimateSequenceDuration(preIds)} min`,
          icon: <Flame size={28} className="text-orange" />,
          done: preDone,
          bg: "border-orange/20",
        },
        {
          href: "/stretch/post",
          label: "Post-Workout Cool-Down",
          sub: `${postIds.length} movements · ~${estimateSequenceDuration(postIds)} min`,
          icon: <Wind size={28} className="text-blue" />,
          done: postDone,
          bg: "border-blue/20",
        },
      ];

  return (
    <div className="p-5 space-y-6 pb-24">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
        <p className="text-muted text-[12px] uppercase tracking-widest mb-1">Mobility</p>
        <h1 className="font-syne text-[32px] font-extrabold leading-tight">Stretch</h1>
        <p className="text-muted text-[13px] mt-1 capitalize">{day} day · Week {week}</p>
      </motion.div>

      {/* Coach emphasis */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl p-4 bg-surface border border-lime/20"
      >
        <p className="text-lime text-[11px] font-bold uppercase tracking-wider mb-1">Coach</p>
        <p className="text-text text-[13px] leading-relaxed">{emphasis}</p>
      </motion.div>

      {/* Session cards */}
      <div className="space-y-3">
        {cards.map((card, i) => (
          <motion.div
            key={card.href}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.1 + i * 0.1, type: "spring", stiffness: 300, damping: 20 }}
          >
            <Link
              href={card.done ? "#" : card.href}
              className={cn(
                "block rounded-2xl p-5 border transition-all active:scale-[0.98]",
                "bg-surface",
                card.done ? "opacity-50 border-border" : card.bg
              )}
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-surface2 flex items-center justify-center shrink-0">
                  {card.done ? (
                    <span className="text-green text-xl">✓</span>
                  ) : (
                    card.icon
                  )}
                </div>
                <div>
                  <p className={cn("font-bold text-[16px]", card.done ? "line-through text-muted" : "text-text")}>
                    {card.label}
                  </p>
                  <p className="text-muted text-[13px] mt-0.5">{card.sub}</p>
                  {card.done && (
                    <p className="text-green text-[12px] font-semibold mt-1">Done today ✓</p>
                  )}
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Quick link to full library */}
      <div className="pt-2">
        <p className="text-muted text-[12px] uppercase tracking-wider mb-3">All constraints</p>
        <div className="rounded-2xl p-4 bg-surface border border-border space-y-2">
          <p className="text-[13px] text-text font-semibold">Active restrictions</p>
          <p className="text-orange text-[12px]">✕ No hamstring stretching (left fibular head)</p>
          <p className="text-orange text-[12px]">✕ No wrist loading — forearms only on floor positions</p>
          <p className="text-muted text-[12px]">Every stretch in this program is safe within these constraints.</p>
        </div>
      </div>
    </div>
  );
}
