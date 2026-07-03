import { Exercise } from "./types";

export const PUSH_EXERCISES: Exercise[] = [
  {
    id: "incline-db-press",
    name: "Incline Dumbbell Press",
    category: "push",
    equipment: "Dumbbells, incline bench (30–45°)",
    gripNote: "NEUTRAL GRIP — palms facing each other throughout",
    setup: "Set bench to 30–45°. Sit back, feet flat. Pick DBs with a hammer/neutral grip. Drive elbows back to unrack.",
    execution:
      "Lower DBs to mid-chest level — elbows at 45° to torso, not flared. Press straight up, squeezing pecs at top. Do not lock out elbows fully.",
    cues: [
      "Chest up, shoulders back and DOWN",
      "Think: push the bench away from you",
      "Squeeze at the top for 1 second",
    ],
    commonMistakes: [
      "Flaring elbows to 90° — this strains the wrist",
      "Letting shoulders roll forward at the top",
      "Dropping the DBs too fast — own the negative",
    ],
    ramanNote:
      "This is your primary pressing movement for the whole 8 weeks. The neutral grip completely bypasses the wrist injury stress point. Start lighter than you think — the angle is humbling.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "12", tempo: "3-1-1-0", notes: "Light. Find the groove." },
      { weeks: "3–4", sets: 4, reps: "10", tempo: "3-1-1-0", notes: "+2.5kg from Week 1 weight." },
      { weeks: "5–6", sets: 4, reps: "8", tempo: "3-0-1-0", notes: "Heavier. Rest 2.5 min between sets." },
      { weeks: "7–8", sets: 5, reps: "6–8", tempo: "2-0-1-1", notes: "Working weight. Leave 1 rep in tank." },
    ],
  },
  {
    id: "cable-fly",
    name: "Cable Crossover / Pec Deck",
    category: "push",
    equipment: "Cable machine (set high) or Pec Deck",
    gripNote: "Neutral handle on cables. Pec deck is fine as-is.",
    setup:
      "Cables: step forward, slight forward lean, slight bend in elbows. Pec deck: adjust seat so handles are at mid-chest.",
    execution:
      "Bring hands together in a wide arc — like hugging a barrel. At the centre, squeeze pecs for 2 seconds. Return slowly.",
    cues: [
      "Lead with the elbows, not the hands",
      "Feel the stretch at full extension — don't rush it",
      "2-second peak contraction every rep",
    ],
    commonMistakes: [
      "Bending elbows too much — turns it into a press",
      "Using momentum to swing the weight",
      "Shrugging the shoulders up",
    ],
    ramanNote: "Great isolation finisher. Do this AFTER compound pressing, never before.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "15", notes: "Light, feel the stretch." },
      { weeks: "3–4", sets: 3, reps: "12" },
      { weeks: "5–6", sets: 3, reps: "12", notes: "Add a drop set on final set." },
      { weeks: "7–8", sets: 4, reps: "12", notes: "Full stretch, full squeeze every rep." },
    ],
  },
  {
    id: "shoulder-press-db",
    name: "Seated Dumbbell Shoulder Press",
    category: "push",
    equipment: "Dumbbells, upright bench",
    gripNote: "Neutral or slight rotation allowed — avoid full pronation",
    setup:
      "Sit upright, back supported. DBs at shoulder height, elbows slightly in front of the body — not out to sides.",
    execution:
      "Press overhead. At top, bring DBs slightly inward (not clanking). Lower to ear level — no lower than that.",
    cues: [
      "Keep ribcage down — don't arch into your lower back",
      "Slight forward lean (10°) is fine",
      "Squeeze traps and delts at top",
    ],
    commonMistakes: [
      "Going too wide — shoulder impingement risk",
      "Locking elbows out completely at top",
      "Using lower back to grind through sticking point",
    ],
    ramanNote:
      "Overhead pressing is wrist-sensitive. If you feel ANY twinge, switch to the Arnold press pattern — it naturally finds your most comfortable wrist position through the range.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "12" },
      { weeks: "3–4", sets: 3, reps: "10", notes: "+2.5kg" },
      { weeks: "5–6", sets: 4, reps: "8" },
      { weeks: "7–8", sets: 4, reps: "8", notes: "Heavy. Full reset between reps if needed." },
    ],
  },
  {
    id: "lateral-raise",
    name: "Lateral Raise",
    category: "push",
    equipment: "Dumbbells or cables",
    setup: "Stand, slight bend in knees. DBs at sides, very slight bend in elbows.",
    execution:
      "Lead with the elbows — raise until arms are parallel to floor. Pinky higher than thumb at top. Lower slowly (3 seconds).",
    cues: [
      "Think: pour water out of a jug at the top",
      "Do NOT shrug",
      "The negative (lowering) is where the gains are",
    ],
    commonMistakes: [
      "Going too heavy and using momentum",
      "Raising above parallel — no added benefit",
      "Elbows dropping — it becomes a front raise",
    ],
    progression: [
      { weeks: "1–2", sets: 3, reps: "15", notes: "Light. Strict form." },
      { weeks: "3–4", sets: 3, reps: "12" },
      { weeks: "5–6", sets: 3, reps: "12", notes: "Consider cable laterals for constant tension." },
      { weeks: "7–8", sets: 4, reps: "12", notes: "Triple drop set on last set." },
    ],
  },
  {
    id: "tricep-pushdown",
    name: "Tricep Pushdown (Rope or V-bar)",
    category: "push",
    equipment: "Cable machine, rope or V-bar attachment",
    gripNote: "Rope = natural neutral. V-bar = slightly pronated but low wrist stress.",
    setup:
      "Stand close to cable, elbows pinned to sides at roughly 90°. Hinge slightly forward at the hips.",
    execution:
      "Push down until arms fully extended. At the bottom — flare the rope handles outward for full tricep peak. Return to 90° only.",
    cues: [
      "Elbows FIXED — they are the pivot point, not the weight hanger",
      "Squeeze at the bottom for 1 second",
      "Don't lean forward more to complete the rep",
    ],
    commonMistakes: [
      "Letting elbows drift forward on the way up",
      "Going past 90° on the return — loads the shoulder",
      "Wrist extension at the bottom (especially V-bar)",
    ],
    ramanNote: "Rope pushdown is the safer option given your wrist. The neutral grip means zero stress on the wrist injury.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "15" },
      { weeks: "3–4", sets: 3, reps: "12" },
      { weeks: "5–6", sets: 3, reps: "10", notes: "Increase cable weight." },
      { weeks: "7–8", sets: 4, reps: "10", notes: "Superset with lateral raises in final week." },
    ],
  },
];
