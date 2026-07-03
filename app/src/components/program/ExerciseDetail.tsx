"use client";

import Link from "next/link";
import { Exercise } from "@/data/types";
import { getCurrentWeek, getPhase } from "@/lib/getWeekPhase";
import { useAppStore } from "@/store/useAppStore";

export default function ExerciseDetail({ exercise }: { exercise: Exercise }) {
  const { programStartDate } = useAppStore();
  const week = getCurrentWeek(programStartDate);
  const phase = getPhase(week);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/program" style={{ color: "var(--muted)", fontSize: 13 }}>← Back</Link>
      </div>

      <div>
        <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>
          {exercise.category}
        </p>
        <h1 style={{ fontFamily: "var(--font-syne)", fontSize: 24, fontWeight: 800, lineHeight: 1.1 }}>
          {exercise.name}
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 13 }}>{exercise.equipment}</p>
      </div>

      {/* Constraint warnings */}
      {exercise.gripNote && (
        <div
          className="rounded-xl p-3"
          style={{ background: "rgba(240,112,48,0.1)", border: "1px solid var(--orange)" }}
        >
          <p style={{ color: "var(--orange)", fontSize: 13, fontWeight: 600 }}>⚠ {exercise.gripNote}</p>
        </div>
      )}

      {/* the athlete's note */}
      {exercise.ramanNote && (
        <div
          className="rounded-xl p-3"
          style={{ background: "var(--surface2)", border: "1px solid var(--border2)" }}
        >
          <p style={{ color: "var(--muted)", fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>
            Coach note
          </p>
          <p style={{ color: "var(--text)", fontSize: 14, marginTop: 4 }}>{exercise.ramanNote}</p>
        </div>
      )}

      {/* Setup */}
      <Section title="Setup" body={exercise.setup} />
      <Section title="Execution" body={exercise.execution} />

      {/* Cues */}
      <div>
        <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
          Cues
        </p>
        <ul className="space-y-1">
          {exercise.cues.map((cue, i) => (
            <li key={i} style={{ color: "var(--text)", fontSize: 14 }}>
              → {cue}
            </li>
          ))}
        </ul>
      </div>

      {/* Mistakes */}
      <div>
        <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
          Common Mistakes
        </p>
        <ul className="space-y-1">
          {exercise.commonMistakes.map((m, i) => (
            <li key={i} style={{ color: "var(--orange)", fontSize: 14 }}>
              ✕ {m}
            </li>
          ))}
        </ul>
      </div>

      {/* Progression */}
      <div>
        <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
          Progression
        </p>
        <div className="space-y-2">
          {exercise.progression.map((p, i) => {
            const [start, end] = p.weeks.split("–").map(Number);
            const active = week >= start && week <= end;
            return (
              <div
                key={i}
                className="rounded-xl p-3"
                style={{
                  background: active ? "var(--surface2)" : "var(--surface)",
                  border: `1px solid ${active ? "var(--lime)" : "var(--border)"}`,
                }}
              >
                <div className="flex justify-between items-start">
                  <p style={{ color: active ? "var(--lime)" : "var(--muted)", fontSize: 12, fontWeight: 600 }}>
                    Weeks {p.weeks}{active ? " ← now" : ""}
                  </p>
                  <p style={{ color: "var(--text)", fontWeight: 700, fontSize: 14 }}>
                    {p.sets}×{p.reps}
                  </p>
                </div>
                {p.tempo && (
                  <p style={{ color: "var(--muted)", fontSize: 12 }}>Tempo: {p.tempo}</p>
                )}
                {p.notes && (
                  <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 2 }}>{p.notes}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <p style={{ color: "var(--muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>
        {title}
      </p>
      <p style={{ color: "var(--text)", fontSize: 14, lineHeight: 1.6 }}>{body}</p>
    </div>
  );
}
