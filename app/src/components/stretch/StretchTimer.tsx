"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { haptics } from "@/lib/haptics";
import { Stretch } from "@/data/types";

interface Props {
  stretch: Stretch;
  onComplete: () => void;
  onSkip: () => void;
}

// Parse duration string to seconds (e.g. "45–60 sec" → 45, "30 sec" → 30)
function parseDurationToSeconds(duration: string): number {
  const match = duration.match(/(\d+)/);
  if (!match) return 30;
  return parseInt(match[1]);
}

type TimerSide = "first" | "second" | "done";

export default function StretchTimer({ stretch, onComplete, onSkip }: Props) {
  const totalSeconds = parseDurationToSeconds(stretch.duration);
  const [seconds, setSeconds] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [side, setSide] = useState<TimerSide>("first");
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const isBilateral = stretch.bilateral;

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          clearInterval(intervalRef.current!);
          haptics.success();
          if (isBilateral && side === "first") {
            // Pause between sides
            setSide("second");
            setRunning(false);
          } else {
            setSide("done");
          }
          return 0;
        }
        if (s === 11) haptics.light();
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [running, isBilateral, side]);

  function handleSwitchSide() {
    setSeconds(totalSeconds);
    setRunning(true);
  }

  function handleDone() {
    onComplete();
  }

  const progress = 1 - seconds / totalSeconds;
  const circumference = 2 * Math.PI * 54;

  const sideLabel =
    isBilateral && side === "first"
      ? "Right side"
      : isBilateral && side === "second"
      ? "Left side"
      : "";

  return (
    <div className="flex flex-col items-center space-y-6 py-4">
      {/* Circular timer */}
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--surface2)" strokeWidth="6" />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke={seconds > 10 ? "var(--lime)" : seconds > 3 ? "var(--orange)" : "var(--red)"}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - (running ? progress : (side === "second" ? 1 : 0)))}
            className="transition-all duration-1000 linear"
          />
        </svg>
        <div className="text-center">
          {side === "done" ? (
            <p className="text-green font-syne font-bold text-2xl">✓</p>
          ) : side === "second" && !running ? (
            <p className="text-lime font-syne font-bold text-sm leading-tight text-center">Switch<br/>sides</p>
          ) : (
            <>
              <p className="font-syne font-bold text-3xl text-text tabular-nums">{seconds}</p>
              <p className="text-muted text-xs">sec</p>
            </>
          )}
        </div>
      </div>

      {/* Side label */}
      {sideLabel && (
        <p className="text-lime font-bold text-sm uppercase tracking-widest">{sideLabel}</p>
      )}

      {/* Breathing cue */}
      <p className="text-muted text-[13px] text-center max-w-[260px] leading-relaxed italic">
        {stretch.breathingCue}
      </p>

      {/* Controls */}
      <div className="flex gap-3 w-full">
        {side === "done" ? (
          <button
            onClick={handleDone}
            className="flex-1 rounded-xl font-bold min-h-[52px] text-[15px] bg-green text-bg active:scale-95 transition-transform shadow-[0_0_20px_rgba(34,197,94,0.3)]"
          >
            Done ✓
          </button>
        ) : side === "second" && !running ? (
          <button
            onClick={handleSwitchSide}
            className="flex-1 rounded-xl font-bold min-h-[52px] text-[15px] bg-lime text-bg active:scale-95 transition-transform shadow-[0_0_20px_rgba(200,241,53,0.3)]"
          >
            Switch to left side →
          </button>
        ) : (
          <>
            <button
              onClick={() => setRunning((r) => !r)}
              className="flex-1 rounded-xl font-semibold min-h-[52px] text-[14px] bg-surface2 border border-border text-text active:scale-95 transition-transform"
            >
              {running ? "Pause" : "Resume"}
            </button>
            <button
              onClick={onSkip}
              className="rounded-xl font-semibold px-5 min-h-[52px] text-[14px] bg-surface border border-border text-muted active:scale-95 transition-transform"
            >
              Skip
            </button>
          </>
        )}
      </div>
    </div>
  );
}
