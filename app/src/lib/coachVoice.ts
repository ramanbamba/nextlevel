/**
 * Rule-based coach voice — no API calls, no latency.
 * All functions are pure and deterministic given the same inputs.
 * Strings are written for the athlete specifically — direct, specific, coach-grade.
 */

import { CheckIn, SessionRecord, TrainingDay } from "@/data/types";
import { getPhase, PHASE_LABELS } from "@/lib/getWeekPhase";

// ─── Types ────────────────────────────────────────────────────────────────────

export type PreSessionBrief = {
  headline: string;     // phase + week goal, 1-2 sentences
  keyCall: string;      // the ONE technique cue that matters most today
  constraint: string;   // the relevant medical rule for today
  readinessNote: string | null; // null if no check-in today
};

export type PostSessionDebrief = {
  headline: string;  // overall verdict
  wellDone: string;  // one specific positive
  fixNext: string;   // one specific improvement for next time
};

// ─── Pre-session briefs ───────────────────────────────────────────────────────

const PRE_BRIEF: Record<
  TrainingDay,
  Record<number, { headline: string; keyCall: string; constraint: string }>
> = {
  push: {
    1: {
      headline: "Reactivation. Today is about groove, not load. Find the incline press movement pattern and lock it in — the weight matters far less than the path you establish.",
      keyCall: "Elbows at 45° to your torso on the incline press — not flared to 90°. Chest up, shoulders pinned back and down throughout the set.",
      constraint: "Neutral grip on all pressing. The wrist injury doesn't take rest days — and neither does this rule.",
    },
    2: {
      headline: "Volume phase. +2.5kg on the incline press from your Week 1-2 working weight. Four working sets. Own the negative — 3 seconds down, every rep.",
      keyCall: "On the shoulder press: ribcage down, slight forward lean (10°). Press overhead without arching into your lower back — your core is braced, not relaxed.",
      constraint: "Neutral or slight-rotation grip on shoulder press. If you feel any wrist twinge, switch to an Arnold press pattern and find your comfortable wrist path.",
    },
    3: {
      headline: "Strength phase. Heavier loads today. Rest 2.5 minutes between compound sets. Leave one rep in the tank on every set — not zero, not two. One.",
      keyCall: "Cable crossover: lead with the elbows, not the hands. Two-second peak contraction at the centre — squeeze the pecs, not the shoulders.",
      constraint: "Neutral grip maintained on all pressing. No pronated barbell pressing under any circumstance.",
    },
    4: {
      headline: "Peak phase. Today you find out what the last seven weeks built. Set your incline press working weight and commit — no warm-set adjustments after set one.",
      keyCall: "Tricep pushdown: elbows pinned to your sides — they are the pivot point, not the weight hanger. Rope handles flare outward at the bottom for full peak contraction.",
      constraint: "Rope attachment for tricep pushdown — zero wrist stress. Neutral grip throughout.",
    },
  },
  pull: {
    1: {
      headline: "Reactivation. Let the lats do the work today. Straps on from the first set — grip should feel like a hook, not a vice.",
      keyCall: "Drive the elbows — not the hands. Think of pulling your elbows toward your back pockets on every lat pulldown rep. The lat stretch at the top is not optional.",
      constraint: "Straps on every pulling and row movement. Every time, no exceptions. The goal is lat fatigue — not grip fatigue.",
    },
    2: {
      headline: "Volume phase. Four sets of lat pulldown. Every rep earns a full stretch at the top — let the shoulder blade rise, then drive it back down and in.",
      keyCall: "Seated cable row: pull to the lower sternum, not the belly. At the peak — chest proud, shoulder blades squeezed together, two full seconds. Then release under control.",
      constraint: "Neutral handle on cable row. Straps on. No exceptions.",
    },
    3: {
      headline: "Strength phase. Heavier on lat pulldown and row. The single-arm DB row has a slight torso rotation at the peak — use it to squeeze the lat harder, not to swing more weight.",
      keyCall: "Face pull: elbows finish HIGH — above shoulder level. At the end position your hands should frame your face. This is a rear delt and rotator cuff movement, not a row.",
      constraint: "Straps for all pulling movements. Hammer curl (neutral) is the default for bicep work — standard curl only if the wrist feels stable.",
    },
    4: {
      headline: "Peak phase. Full pull volume — highest of the program. Pace across the first two exercises. The face pull is non-negotiable on high-volume pull days — it's shoulder insurance.",
      keyCall: "Single-arm DB row: full stretch at the bottom, let the shoulder blade drop. Then drive the elbow up and slightly back — like starting a lawnmower. Hip rotation of 10°, not 30°.",
      constraint: "Straps. Use them on the DB row too if going heavy. Your lat does the work, not your grip.",
    },
  },
  legs: {
    1: {
      headline: "Reactivation. The seated leg curl is simultaneously your strength exercise and your hamstring rehabilitation. The 4-second eccentric negative is the treatment — not a suggestion.",
      keyCall: "Seated leg curl: 2 seconds to contract, 4 seconds on the return. Every rep. Hips flat — if they're rising off the seat, you've gone too heavy.",
      constraint: "Pain ceiling 3/10 on all hamstring work. If the outer knee or fibular head speaks above that — stop. Rest 2 minutes. Reduce load. If it persists, skip and move on.",
    },
    2: {
      headline: "Volume phase. The RDL goes ahead only if the insertion is silent — zero pain at the back of the knee/fibular head during the stretch. If it speaks at any load, substitute an extra set of leg curls.",
      keyCall: "Goblet squat: sit DOWN between the knees, not forward. Knees tracking over toes, pushed outward. Hit below parallel — the depth is the point.",
      constraint: "Pain ceiling 3/10 throughout. Seated leg curl is safer than lying — the pre-stretch of the seated position is part of the rehab protocol.",
    },
    3: {
      headline: "Strength phase. Heavier goblet and leg press. The leg curl stays controlled — 4-second negative — regardless of the load increase. This is the week where cutting the eccentric tempo would undo weeks of tendon remodelling.",
      keyCall: "Leg press: lower back glued to the pad on the descent. Feet mid-platform. Don't lock out the knees at the top — it's not a pause, it's a reversal.",
      constraint: "RDL: stop the moment the lower back rounds. That's your range today. Not the ROM of Week 7.",
    },
    4: {
      headline: "Peak phase. Full legs protocol — pace yourself. Seated leg curl comes after the heavy compound work for a reason: fatigued quads reduce compensatory loading on the hamstring insertion.",
      keyCall: "Calf raise: full stretch at the bottom — most people skip it. Hold at the top for one second every rep. This isn't a warm-up movement.",
      constraint: "If leg pain rises above 3/10 on any set — stop that exercise. Pain ceiling applies to every rep of every set, not just the first.",
    },
  },
  cardio: {
    1: {
      headline: "Incline treadmill — the best fat-loss cardio for your tendon situation. 30 minutes, 8-10% incline, 5-5.5 km/h. Short strides. No running.",
      keyCall: "Short strides throughout. Hips underneath you — not behind you. Let the incline load your posterior chain, not your stride length.",
      constraint: "No long strides in the early weeks. If the left leg begins pulling, reduce incline before reducing speed.",
    },
    2: {
      headline: "35 minutes today. 10% incline, 5.5 km/h. You can introduce slight tempo walk intervals (30 sec faster / 60 sec steady) if the leg is clean.",
      keyCall: "Tempo walk intervals: faster pace, same short stride. Don't compensate by lengthening your stride when speed goes up.",
      constraint: "No running yet. Tempo walks only if the left leg is at 0-1/10 pain the entire time.",
    },
    3: {
      headline: "40 minutes. 10-12% incline. If the left leg has been pain-free for two consecutive sessions, you can attempt a 5-minute slow jog. Assess mid-jog — not after.",
      keyCall: "If jogging: forefoot strike, short stride, upright posture. Stop at the first hint of distal hamstring loading above 2/10.",
      constraint: "Slow jog protocol only if leg pain has been 0/10 for the last two sessions. Non-negotiable.",
    },
    4: {
      headline: "40 minutes. Jog 2×5 minutes if the leg allows. Walk intervals in between. This is your conditioning benchmark before the Week 8 review with Dr. Naveen.",
      keyCall: "Jog intervals: short strides, easy pace. You're proving the tendon can handle sustained load — not setting a speed record.",
      constraint: "Book the Dr. Naveen follow-up if you haven't. End of Week 8 is the target review. Do it today.",
    },
  },
  rest: {
    1: { headline: "Rest day. Growth happens outside the gym.", keyCall: "", constraint: "" },
    2: { headline: "Rest day. Growth happens outside the gym.", keyCall: "", constraint: "" },
    3: { headline: "Rest day. Growth happens outside the gym.", keyCall: "", constraint: "" },
    4: { headline: "Rest day. Growth happens outside the gym.", keyCall: "", constraint: "" },
  },
};

export function getPreSessionBrief(
  day: TrainingDay,
  week: number,
  checkIn: CheckIn | null
): PreSessionBrief {
  const phase = getPhase(week);
  const dayBrief = PRE_BRIEF[day]?.[phase] ?? PRE_BRIEF[day]?.[1];

  let readinessNote: string | null = null;
  if (checkIn) {
    const s = checkIn.readinessScore;
    if (s < 40) {
      readinessNote = `Readiness is low today (${s}). Cap load at 80% and exit early if needed — an honest session beats a forced one.`;
    } else if (s < 60) {
      readinessNote = `Moderate readiness (${s}). Warm up carefully and let the first set inform your working weight.`;
    } else if (s >= 85) {
      readinessNote = `High readiness (${s}). Good day to push. Track weights carefully — PRs are made on days like this.`;
    }
    if (checkIn.wristPain > 5) {
      readinessNote = (readinessNote ? readinessNote + " " : "") +
        `Wrist is elevated (${checkIn.wristPain}/10) — straps on everything, no exceptions.`;
    }
    if (checkIn.legPain > 5) {
      readinessNote = (readinessNote ? readinessNote + " " : "") +
        `Left leg is flaring (${checkIn.legPain}/10) — strict 4 s eccentric on curls. Skip RDL if pain persists past the warm-up set.`;
    }
  }

  return {
    headline:     dayBrief?.headline    ?? "",
    keyCall:      dayBrief?.keyCall     ?? "",
    constraint:   dayBrief?.constraint  ?? "",
    readinessNote,
  };
}

// ─── Post-session debrief ─────────────────────────────────────────────────────

interface DebriefInput {
  day: TrainingDay;
  week: number;
  completedSets: Record<string, { weight: number; reps: number }[]>;
  painLog: Record<string, number>;
  prCount: number;
  prNames: string[];
  totalVolumeKg: number;
  prevSameDay: SessionRecord | null;
}

export function getPostSessionDebrief({
  day,
  week,
  completedSets,
  painLog,
  prCount,
  prNames,
  totalVolumeKg,
  prevSameDay,
}: DebriefInput): PostSessionDebrief {
  const pains    = Object.values(painLog);
  const avgPain  = pains.length ? pains.reduce((a, b) => a + b, 0) / pains.length : 0;
  const totalSets = Object.values(completedSets).reduce((sum, s) => sum + s.length, 0);
  const volumeDelta = prevSameDay ? totalVolumeKg - prevSameDay.totalVolumeKg : null;

  // Headline
  let headline: string;
  if (prCount > 0 && totalSets > 0 && avgPain <= 2) {
    headline = "Exceptional. Personal records set, all targets hit, pain minimal. This is what eight weeks of consistent work looks like.";
  } else if (prCount > 0 && avgPain <= 3) {
    headline = "Strong session. Personal records logged and friction was manageable. You're ahead of the programme curve.";
  } else if (totalSets > 0 && avgPain <= 1) {
    headline = "Solid execution. Pain-free, targets hit. The compound effect of showing up is building.";
  } else if (totalSets > 0 && avgPain > 3) {
    headline = "Work was done, but pain was present. Noted in the log — monitor the trend across the next two sessions before adjusting load.";
  } else if (totalSets === 0) {
    headline = "Minimal sets logged. An incomplete session still counts as showing up — that matters.";
  } else {
    headline = "Protocol complete. Consistent effort across the week builds the base. Keep showing up.";
  }

  // Well done
  let wellDone: string;
  if (prCount > 0) {
    const nameStr = prNames.length > 0 ? prNames[0] : "an exercise";
    wellDone = `Personal record on ${nameStr}. That's not luck — it's the accumulated effect of correct loading and recovery.`;
  } else if (avgPain === 0) {
    wellDone = "Pain-free session. The rehab protocol is working. The eccentric loading is doing its job.";
  } else if (volumeDelta !== null && volumeDelta > 0) {
    wellDone = `Volume up ${Math.round(volumeDelta)}kg from your last ${day} session. Progressive overload is active and measurable.`;
  } else if (week <= 2) {
    wellDone = "Early in the programme and already building the movement patterns. Consistency now pays dividends in Week 5.";
  } else {
    wellDone = "You showed up and executed. That's the most important variable in any training programme.";
  }

  // Fix next
  const highPainExercises = Object.entries(painLog)
    .filter(([, v]) => v > 3)
    .map(([id]) => id.replace(/-/g, " "));

  let fixNext: string;
  if (highPainExercises.length > 0) {
    fixNext = `Pain was above 3/10 on ${highPainExercises[0]}. Reduce load by 10% next session and reassess. Don't push through — that's how an acute issue becomes a chronic one.`;
  } else if (volumeDelta !== null && volumeDelta < -500) {
    fixNext = `Volume was down from your last ${day} session. Check sleep and recovery — if both are solid, bump the working weight by 2.5kg.`;
  } else if (day === "legs") {
    fixNext = "Next legs session: confirm the 4-second negative on every leg curl rep. Count it out loud if needed — the tempo is the therapy.";
  } else if (day === "push" && week < 6) {
    fixNext = "Next push session: add 2.5kg to the incline press working set if today felt like you left more than one rep in the tank.";
  } else if (day === "pull") {
    fixNext = "Next pull session: focus on the full lat stretch at the top of the pulldown. Most of the adaptation happens in the stretched position.";
  } else {
    fixNext = "Next session: if today's working weights felt controlled, add 2.5kg to the main compound lift. Progress requires a clear signal.";
  }

  return { headline, wellDone, fixNext };
}

// ─── Sunday Letter ────────────────────────────────────────────────────────────

export function getSundayLetter(
  week: number,
  programStartDate: string | null,
  sessionHistory: SessionRecord[],
  checkInHistory: CheckIn[]
): string {
  if (!programStartDate) return "";

  const phase      = getPhase(week);
  const phaseLabel = PHASE_LABELS[phase];

  // Sessions this week
  const start = new Date(programStartDate);
  start.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysSinceStart  = Math.floor((today.getTime() - start.getTime()) / 86_400_000);
  const weekStart = new Date(start);
  weekStart.setDate(weekStart.getDate() + Math.floor(daysSinceStart / 7) * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const thisWeekSessions = sessionHistory.filter(s => {
    const d = new Date(s.date);
    return d >= weekStart && d < weekEnd && s.day !== "rest";
  });

  const sessionCount   = thisWeekSessions.length;
  const totalVolume    = thisWeekSessions.reduce((s, r) => s + r.totalVolumeKg, 0);
  const pains          = thisWeekSessions.flatMap(s => Object.values(s.painLog));
  const avgPainWeek    = pains.length ? pains.reduce((a, b) => a + b, 0) / pains.length : 0;

  // Check-ins this week
  const thisWeekCheckIns = checkInHistory.filter(c => {
    const d = new Date(c.date);
    return d >= weekStart && d < weekEnd;
  });
  const avgReadiness = thisWeekCheckIns.length
    ? Math.round(thisWeekCheckIns.reduce((s, c) => s + c.readinessScore, 0) / thisWeekCheckIns.length)
    : null;

  // Build the letter
  const lines: string[] = [];

  // Opening — week verdict
  if (sessionCount >= 3) {
    lines.push(`Week ${week} done. Three sessions in — that's the programme baseline, and you hit it.`);
  } else if (sessionCount === 2) {
    lines.push(`Week ${week} filed with two sessions. Two is better than one. Three next week — that's the target.`);
  } else if (sessionCount === 1) {
    lines.push(`Week ${week} had one session logged. Life happens. But one session is still one more than zero — reset and push for the full programme next week.`);
  } else {
    lines.push(`No sessions logged for Week ${week}. This happens. The programme doesn't end here — it restarts Monday.`);
  }

  // Volume
  if (totalVolume > 0) {
    lines.push(`Total weekly yield: ${totalVolume.toLocaleString()}kg moved.`);
  }

  // Pain trend
  if (avgPainWeek === 0 && sessionCount > 0) {
    lines.push(`Pain log: clean. The eccentric loading protocol on the hamstring and the neutral grip on pressing are doing their jobs.`);
  } else if (avgPainWeek > 0 && avgPainWeek <= 2) {
    lines.push(`Pain log: minor friction across the week (avg ${avgPainWeek.toFixed(1)}/10). Within acceptable range — monitor the trend.`);
  } else if (avgPainWeek > 2) {
    lines.push(`Pain log flagged (avg ${avgPainWeek.toFixed(1)}/10). This is data, not failure. Identify which exercise drove it and reduce load by 10% next session.`);
  }

  // Readiness average
  if (avgReadiness !== null) {
    if (avgReadiness >= 70) {
      lines.push(`Average readiness this week: ${avgReadiness}. Recovery is solid — lean into next week's loading.`);
    } else if (avgReadiness >= 50) {
      lines.push(`Average readiness this week: ${avgReadiness}. Sleep and recovery need attention. Prioritise 7+ hours.`);
    } else {
      lines.push(`Average readiness this week: ${avgReadiness}. Body is under-recovered. Next week: protect sleep above all else.`);
    }
  }

  // Next week preview
  const nextWeek  = Math.min(week + 1, 8);
  const nextPhase = getPhase(nextWeek);
  if (nextPhase !== phase) {
    lines.push(`Next week enters Phase ${nextPhase}: ${PHASE_LABELS[nextPhase]}. ${getPhaseTransitionNote(nextPhase)}`);
  } else {
    lines.push(getPhaseProgressionNote(phase, nextWeek));
  }

  // Collagen reminder
  lines.push(`Collagen + Vitamin C, 45 minutes before each session. Set the alarm tonight — it only works if it's timed.`);

  // Closing
  if (week === 7) {
    lines.push(`One week left. Book the Dr. Naveen follow-up for end of Week 8 if you haven't already.`);
  } else if (week < 8) {
    lines.push(`See you Monday.`);
  } else {
    lines.push(`Week 8 complete. Time to review with Dr. Naveen and decide what comes next.`);
  }

  return lines.join("\n\n");
}

function getPhaseTransitionNote(phase: number): string {
  switch (phase) {
    case 2: return "Sets go from 3 to 4, load increases by 2.5kg on the main compounds. Your form from Phase 1 is the foundation — don't let higher load erode the groove you built.";
    case 3: return "Load goes up, reps come down. Rest between compound sets extends to 2.5 minutes. This is where strength is built — not just trained.";
    case 4: return "Peak phase. Final two weeks. Highest loads of the programme. You've earned the right to push — do it with the same intent you started with.";
    default: return "";
  }
}

function getPhaseProgressionNote(phase: number, week: number): string {
  switch (phase) {
    case 1: return `Week ${week} of Reactivation. Keep building the movement patterns — the load will come.`;
    case 2: return `Week ${week} of Volume phase. Aim for +2.5kg on the main compound if last week felt controlled.`;
    case 3: return `Week ${week} of Strength phase. Working sets get heavier. Rest fully between sets — the adaptation is in the recovery, not the rep.`;
    case 4: return `Final week of Peak phase. Leave nothing on the table — but stay inside the pain protocol.`;
    default: return "";
  }
}
