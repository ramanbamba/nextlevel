export const CONSTRAINTS = {
  wrist: {
    condition: "Right wrist injury (0.5 × 1.1 cm) — diagnosed Dr. Naveen Kumar",
    rules: [
      "Neutral grip ONLY on all pressing movements",
      "Lifting straps required on all pulling and deadlift movements",
      "No pronated barbell pressing",
      "No wrist flexion/extension under load",
    ],
  },
  leg: {
    condition: "Distal hamstring tendon strain — left leg, insertion at fibular head",
    rules: [
      "No hamstring stretching",
      "Seated leg curl preferred over lying leg curl",
      "Eccentric loading is the rehab tool — slow 3–4 second negatives",
      "Pain ceiling: 3/10 during any exercise — stop if exceeded",
      "No long strides during cardio in early weeks",
    ],
  },
  painProtocol: {
    ceiling: 3,
    unit: "out of 10",
    action:
      "Stop the set. Rest 2 min. Attempt once more at reduced load. If still above 3/10 — skip the exercise, note it, move on.",
  },
};
