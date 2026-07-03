import { Exercise } from "./types";

export const PULL_EXERCISES: Exercise[] = [
  {
    id: "lat-pulldown",
    name: "Lat Pulldown (Neutral/Wide grip)",
    category: "pull",
    equipment: "Cable machine, wide bar or neutral V-bar",
    gripNote: "STRAPS REQUIRED. Use V-bar for neutral grip option.",
    setup: "Sit, pad locked over thighs. Grip shoulder-width or neutral. Slight backward lean (15–20°).",
    execution:
      "Pull bar to upper chest — lead with elbows driving DOWN and BACK. Squeeze lats at bottom. Return slowly (3 sec).",
    cues: [
      "Think: put your elbows in your back pockets",
      "Chest stays up — don't curl forward",
      "Full lat stretch at the top — let the shoulder blade rise",
    ],
    commonMistakes: [
      "Pulling behind the neck — cervical spine risk",
      "Rounding the upper back to get the bar down",
      "Using biceps more than lats — fix by thinking elbows, not hands",
    ],
    ramanNote:
      "Straps are non-negotiable here. Your grip should be a hook — the strap does the holding so your wrist stays neutral.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "12", tempo: "3-1-1-0" },
      { weeks: "3–4", sets: 4, reps: "10", tempo: "3-1-1-0" },
      { weeks: "5–6", sets: 4, reps: "8", notes: "Increase weight. Still strict form." },
      { weeks: "7–8", sets: 4, reps: "8", notes: "Consider single-arm cable pulldown variation on 1 of the 4 sets." },
    ],
  },
  {
    id: "seated-cable-row",
    name: "Seated Cable Row",
    category: "pull",
    equipment: "Cable machine, neutral handle (parallel grip)",
    gripNote: "STRAPS REQUIRED. Neutral handle only.",
    setup:
      "Sit upright, knees slightly bent, feet on platform. Strap in. Slight forward lean at the hips to start.",
    execution:
      "Pull handle to lower sternum/upper abdomen. Elbows drive back past the body. Squeeze shoulder blades together at peak. Slow return.",
    cues: [
      "Drive elbows — not hands — toward the wall behind you",
      "Chest proud at peak contraction",
      "Don't rock back to pull more weight",
    ],
    commonMistakes: [
      "Using lumbar extension to add momentum",
      "Not retracting the scapula at all — it's a lat pull, not a bicep curl",
      "Letting shoulders roll forward on the way out",
    ],
    progression: [
      { weeks: "1–2", sets: 3, reps: "12" },
      { weeks: "3–4", sets: 4, reps: "10" },
      { weeks: "5–6", sets: 4, reps: "8", notes: "Add 5kg to what felt heavy in Phase 1." },
      { weeks: "7–8", sets: 4, reps: "8", notes: "Pause 2 seconds at peak contraction every rep." },
    ],
  },
  {
    id: "single-arm-db-row",
    name: "Single-Arm Dumbbell Row",
    category: "pull",
    equipment: "Dumbbell, flat bench for support",
    gripNote: "Natural grip. STRAP the working hand if you go heavy.",
    setup:
      "Plant one knee and same-side hand on the bench. Opposite foot on the floor. Flat back, parallel to floor.",
    execution:
      "Row the DB to hip level — elbow drives up and back. At peak, rotate torso SLIGHTLY (10°) to squeeze the lat harder. Lower fully.",
    cues: [
      "Think: starting a lawnmower — drive the elbow up",
      "Keep the neck neutral — don't crane up",
      "Full stretch at the bottom — let shoulder blade drop",
    ],
    commonMistakes: [
      "Rowing to the chest (turns into a rear delt exercise)",
      "Twisting the whole torso (turns into a swing)",
      "Rushing — this is a quality exercise, not a fast one",
    ],
    ramanNote:
      "This is where you'll feel the most lat activation. The unilateral nature also helps identify and correct the left-right imbalances that months of rest may have created.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "12 each side" },
      { weeks: "3–4", sets: 3, reps: "10 each side" },
      { weeks: "5–6", sets: 4, reps: "8 each side" },
      { weeks: "7–8", sets: 4, reps: "8 each side", notes: "Increase load. Use strap." },
    ],
  },
  {
    id: "face-pull",
    name: "Face Pull",
    category: "pull",
    equipment: "Cable machine, rope attachment, set at eye level",
    setup:
      "Rope at face height. Slight squat stance. Pull rope toward your face, separating the handles at the end.",
    execution:
      "Pull to forehead/temples level. At peak: external rotate (hands end up 'framing your face', elbows high). Return slowly.",
    cues: [
      "Elbows finish HIGH — above shoulder level",
      "Think: 'double bicep pose' at the end of each rep",
      "This is a REAR DELT and rotator cuff exercise — not a bicep exercise",
    ],
    commonMistakes: [
      "Pulling too low (to chin) — it becomes a row",
      "Not externally rotating at the end",
      "Going too heavy — this is a high-rep, controlled movement",
    ],
    ramanNote:
      "Critical exercise for your long-term shoulder health. The external rotation component counteracts all the pressing you're doing. Never skip this.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "20", notes: "Very light. Focus on the rotation." },
      { weeks: "3–4", sets: 3, reps: "15" },
      { weeks: "5–6", sets: 3, reps: "15", notes: "Add slight weight." },
      { weeks: "7–8", sets: 3, reps: "15", notes: "Same weight, better control." },
    ],
  },
  {
    id: "bicep-curl",
    name: "Hammer / Alternating Bicep Curl",
    category: "pull",
    equipment: "Dumbbells",
    gripNote:
      "Hammer curl (neutral) is preferred — zero wrist stress. Standard curl is OK if wrist feels stable.",
    setup: "Stand tall. DBs at sides, neutral grip for hammer. Elbows pinned to sides.",
    execution:
      "Curl one arm at a time (alternating) or both together. Squeeze at the top. Lower fully (3 seconds).",
    cues: [
      "Don't swing the torso to get the DB up",
      "Full extension at the bottom — don't cheat the range",
      "Supinate (rotate to palm-up) ONLY on standard curl, not hammer",
    ],
    commonMistakes: [
      "Partial reps at the bottom",
      "Elbow drifting forward at the top",
      "Using momentum after first 3 reps",
    ],
    progression: [
      { weeks: "1–2", sets: 3, reps: "12", notes: "Hammer curl, alternating." },
      { weeks: "3–4", sets: 3, reps: "10", notes: "Can introduce incline DB curl for stretch." },
      { weeks: "5–6", sets: 3, reps: "10", notes: "Add cable curl as a second bicep exercise." },
      { weeks: "7–8", sets: 4, reps: "10", notes: "Superset hammer + cable curl." },
    ],
  },
];
