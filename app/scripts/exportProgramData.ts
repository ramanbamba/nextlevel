// Exports the program data layer to JSON for the native iOS app bundle.
// Run: npx tsx scripts/exportProgramData.ts
import { writeFileSync, mkdirSync } from "fs";
import { PUSH_EXERCISES } from "../src/data/pushExercises";
import { PULL_EXERCISES } from "../src/data/pullExercises";
import { LEGS_EXERCISES } from "../src/data/legsExercises";
import { CARDIO_SESSION } from "../src/data/cardio";
import { MORNING_REHAB } from "../src/data/morningRehab";
import { SUPPLEMENTS } from "../src/data/supplements";
import { COACHING_RULES } from "../src/data/coachingRules";
import { CONSTRAINTS } from "../src/data/constraints";
import { DYNAMIC_STRETCHES } from "../src/data/stretches/dynamicStretches";
import { STATIC_STRETCHES } from "../src/data/stretches/staticStretches";
import { STRETCH_SEQUENCES } from "../src/data/stretches/sequences";

const out = {
  dynamicStretches: DYNAMIC_STRETCHES,
  staticStretches: STATIC_STRETCHES,
  stretchSequences: STRETCH_SEQUENCES,
  pushExercises: PUSH_EXERCISES,
  pullExercises: PULL_EXERCISES,
  legsExercises: LEGS_EXERCISES,
  cardio: CARDIO_SESSION,
  morningRehab: MORNING_REHAB,
  supplements: SUPPLEMENTS,
  coachingRules: COACHING_RULES,
  constraints: CONSTRAINTS,
};

mkdirSync("../ios/NextLevel/Resources", { recursive: true });
writeFileSync("../ios/NextLevel/Resources/program.json", JSON.stringify(out, null, 2));
console.log("Exported program.json");
