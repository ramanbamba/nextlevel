import { Exercise } from "./types";

export const LEGS_EXERCISES: Exercise[] = [
  {
    id: "goblet-squat",
    name: "Goblet Squat",
    category: "legs",
    equipment: "One heavy dumbbell or kettlebell",
    gripNote: "Neutral grip, cupping the dumbbell head. No wrist stress.",
    setup:
      "Feet shoulder-width, slight toe out (15–30°). Hold DB vertically at chest. Elbows point DOWN.",
    execution:
      "Sit DOWN between the knees — not just forward. Hit parallel or below. Drive through the full foot to stand. Keep chest up throughout.",
    cues: [
      "Knees track over toes — push them out",
      "Chest stays tall — don't cave forward at the bottom",
      "Drive through heel AND midfoot on the way up",
    ],
    commonMistakes: [
      "Caving knees inward",
      "Too much forward lean (usually means ankles need work)",
      "Partial range of motion — get below parallel",
    ],
    ramanNote:
      "Your primary quad builder for now. The goblet position naturally keeps you upright and doesn't load the wrist the way a barbell back squat would. When the wrist clears, we can revisit barbell squats.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "12", notes: "Moderate weight. Prioritise depth." },
      { weeks: "3–4", sets: 4, reps: "10", notes: "Heavier DB." },
      { weeks: "5–6", sets: 4, reps: "8", notes: "Consider belt squat if gym has one." },
      { weeks: "7–8", sets: 4, reps: "8", notes: "Pause 2 sec at the bottom of every rep." },
    ],
  },
  {
    id: "leg-press",
    name: "Leg Press",
    category: "legs",
    equipment: "Leg press machine",
    setup:
      "Feet mid-platform, shoulder-width. Do NOT lock knees at the top. Lower until thighs ~90° to torso.",
    execution:
      "Lower the platform under control (3 seconds). At the bottom — knee tracks over toe, lower back stays FLAT. Drive through the full foot.",
    cues: [
      "Feet position changes the muscle emphasis — mid platform hits quads well",
      "Keep lower back glued to the pad on the way down",
      "Don't let hips rise off the seat at the bottom",
    ],
    commonMistakes: [
      "Going too heavy and losing lumbar control",
      "Full knee lockout at the top (joint stress)",
      "Feet too high (becomes glute exercise) or too low (knee stress)",
    ],
    progression: [
      { weeks: "1–2", sets: 3, reps: "12" },
      { weeks: "3–4", sets: 4, reps: "10", notes: "Add a plate." },
      { weeks: "5–6", sets: 4, reps: "8" },
      { weeks: "7–8", sets: 4, reps: "8", notes: "Heavy. Rest 3 min between sets." },
    ],
  },
  {
    id: "seated-leg-curl",
    name: "Seated Leg Curl",
    category: "legs",
    equipment: "Seated leg curl machine",
    setup:
      "Adjust so back of knee sits at the edge of the seat. Ankle pad just above the ankle bone. Sit upright.",
    execution:
      "Curl the weight SLOWLY — 3–4 second eccentric (the return, when the leg is straightening) is the rehab tool. Contract fully at the bottom.",
    cues: [
      "SLOW negative — 3 to 4 seconds on the way back up",
      "Don't let the foot/ankle bounce at the top",
      "Hips should stay flat — no rising off the seat",
    ],
    commonMistakes: [
      "Fast, bouncy reps — defeats the tendon remodelling purpose",
      "Lying leg curl instead of seated (seated pre-stretches the hamstring, seated is SAFER for your condition)",
      "Using too much weight and compensating with hip flexion",
    ],
    ramanNote:
      "This is simultaneously your strength exercise AND your rehab exercise. The 3–4 second eccentric is not optional — it's the actual treatment for hamstring tendon strain. Take it seriously on every single rep.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "10", tempo: "2-0-4-0", notes: "Light. 4-second negative is mandatory." },
      { weeks: "3–4", sets: 3, reps: "10", tempo: "2-0-4-0", notes: "Can slightly increase weight if 0/10 pain." },
      { weeks: "5–6", sets: 4, reps: "8", tempo: "2-0-4-0", notes: "Heavier." },
      { weeks: "7–8", sets: 4, reps: "8", tempo: "2-0-3-0", notes: "Progress weight if pain remains below 3/10." },
    ],
  },
  {
    id: "romanian-deadlift",
    name: "Romanian Deadlift (RDL) — Light",
    category: "legs",
    equipment: "Dumbbells or barbell (straps required)",
    gripNote: "STRAPS REQUIRED on barbell. Neutral grip on DBs.",
    setup:
      "Stand tall, feet hip-width. Soft knees. Push hips back as you lower the weight — it's a HINGE, not a squat.",
    execution:
      "Lower until you feel a stretch in the HAMSTRINGS (not lower back). Stop there. Drive hips forward to stand.",
    cues: [
      "Push the floor back with your heels as you stand",
      "Bar/DBs stay close to the body — shins if using barbell",
      "Stop the moment the lower back starts to round — that's your ROM today",
    ],
    commonMistakes: [
      "Going too low and rounding the lower back",
      "Bending the knees too much (turns into a squat)",
      "Rushing the descent — the stretch phase is the point",
    ],
    ramanNote:
      "We go LIGHT here because of the hamstring tendon situation. You should feel a mild stretch but absolutely NO pain at the distal insertion (back of knee/fibular head). If you feel it there at ANY load — skip this exercise and stick to leg curls only.",
    progression: [
      { weeks: "1–2", sets: 3, reps: "12", notes: "DBs, light, monitor for knee pain." },
      { weeks: "3–4", sets: 3, reps: "10", notes: "Add weight ONLY if zero pain at insertion." },
      { weeks: "5–6", sets: 4, reps: "8", notes: "If pain-free, can shift to barbell with straps." },
      { weeks: "7–8", sets: 4, reps: "8", notes: "Standard working weight if fully pain-free." },
    ],
  },
  {
    id: "calf-raise",
    name: "Standing Calf Raise",
    category: "legs",
    equipment: "Smith machine, calf raise machine, or step",
    setup: "Balls of feet on platform, heels hanging off. Full range of motion.",
    execution:
      "Lower heels below the step (full stretch). Rise as high as possible. Hold at the top for 1 second.",
    cues: [
      "Full stretch at the bottom — most people skip this",
      "Don't bounce at the bottom",
      "Squeeze at the top — think standing on tiptoes",
    ],
    commonMistakes: [
      "Partial range of motion (never getting the full stretch)",
      "Going too fast",
      "Bending the knees",
    ],
    progression: [
      { weeks: "1–2", sets: 3, reps: "20" },
      { weeks: "3–4", sets: 3, reps: "15", notes: "Add weight." },
      { weeks: "5–6", sets: 4, reps: "15" },
      { weeks: "7–8", sets: 4, reps: "12", notes: "Heavy, slow, full range." },
    ],
  },
];
