"use client";

import { useState } from "react";
import { Stretch } from "@/data/types";
import { ChevronDown, ChevronUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const POSITION_ICONS: Record<string, string> = {
  standing: "🧍",
  seated: "🪑",
  supine: "🛏",
  "side-lying": "↔",
  prone: "⬇",
  "forearm-floor": "🤸",
};

interface Props {
  stretch: Stretch;
  isActive?: boolean;
  isComplete?: boolean;
  onStart?: () => void;
}

export default function StretchCard({ stretch, isActive, isComplete, onStart }: Props) {
  const [expanded, setExpanded] = useState(isActive ?? false);

  return (
    <div
      className={cn(
        "rounded-2xl border overflow-hidden transition-all duration-300",
        isComplete
          ? "bg-surface border-green/20 opacity-60"
          : isActive
          ? "bg-surface border-lime shadow-[0_0_20px_rgba(200,241,53,0.1)]"
          : "bg-surface border-border"
      )}
    >
      {/* Constraint warning — always shown at top if present */}
      {stretch.constraintWarning && (
        <div className="flex items-start gap-2 px-4 py-3 border-b border-orange/20 bg-orange/5">
          <AlertTriangle size={15} className="text-orange shrink-0 mt-0.5" />
          <p className="text-orange text-[12px] font-medium leading-snug">{stretch.constraintWarning}</p>
        </div>
      )}

      {/* Header row */}
      <button
        className="w-full flex items-start gap-3 p-4 text-left"
        onClick={() => setExpanded((e) => !e)}
      >
        <span className="text-xl mt-0.5 shrink-0">{POSITION_ICONS[stretch.position] ?? "•"}</span>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={cn("font-bold text-[15px] leading-tight", isComplete ? "text-green line-through" : "text-text")}>
              {stretch.name}
            </p>
            {stretch.phase === "dynamic" && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue/10 text-blue">
                Dynamic
              </span>
            )}
          </div>
          <p className="text-muted text-[12px] mt-0.5">
            {stretch.duration}
            {stretch.sets && stretch.sets > 1 ? ` · ${stretch.sets} sets` : ""}
            {stretch.bilateral ? " · each side" : ""}
          </p>
          {/* Target areas */}
          <div className="flex flex-wrap gap-1 mt-1.5">
            {stretch.targetAreas.slice(0, 3).map((area) => (
              <span
                key={area}
                className="text-[10px] px-1.5 py-0.5 rounded-full bg-surface2 text-muted"
              >
                {area}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isComplete && <CheckCircle2 size={18} className="text-green" />}
          {expanded ? (
            <ChevronUp size={16} className="text-muted" />
          ) : (
            <ChevronDown size={16} className="text-muted" />
          )}
        </div>
      </button>

      {/* Expanded content */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
              <Section title="Setup" body={stretch.setup} />
              <Section title="Execution" body={stretch.execution} />

              {/* Breathing cue */}
              <div className="rounded-xl px-3 py-2.5 bg-surface2 border border-border">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-1">Breathing</p>
                <p className="text-[13px] text-text leading-relaxed">{stretch.breathingCue}</p>
              </div>

              {/* Coach note */}
              {stretch.coachNote && (
                <div className="rounded-xl px-3 py-2.5 border-l-2 border-lime bg-lime/5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-lime mb-1">Coach</p>
                  <p className="text-[13px] text-text leading-relaxed">{stretch.coachNote}</p>
                </div>
              )}

              {/* Progression note */}
              {stretch.progressionNote && (
                <p className="text-[12px] text-muted italic">{stretch.progressionNote}</p>
              )}

              {/* Start button */}
              {onStart && !isComplete && (
                <button
                  onClick={(e) => { e.stopPropagation(); onStart(); }}
                  className="w-full rounded-xl font-bold min-h-[44px] text-[14px] mt-1 bg-lime text-bg active:scale-95 transition-transform shadow-[0_0_20px_rgba(200,241,53,0.3)]"
                >
                  Start Timer →
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-1">{title}</p>
      <p className="text-[13px] text-text leading-relaxed">{body}</p>
    </div>
  );
}
