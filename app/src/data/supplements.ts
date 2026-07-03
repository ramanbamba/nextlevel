import { Supplement } from "./types";

export const SUPPLEMENTS: Supplement[] = [
  {
    name: "Hydrolysed Collagen + Vitamin C",
    dose: "10–15g collagen + 500mg Vitamin C",
    timing: "30–60 min before training",
    purpose: "Tendon repair — hamstring and wrist ligament support",
    priority: "HIGH",
    note: "This is the most evidence-backed intervention for tendon strain. The Vitamin C is essential — collagen synthesis is Vitamin C dependent.",
  },
  {
    name: "Creatine Monohydrate",
    dose: "5g daily",
    timing: "Any time — consistency matters more than timing",
    purpose: "Strength, muscle retention, cognitive function",
    priority: "HIGH",
    note: "No loading phase needed. Takes ~4 weeks to fully saturate muscles.",
  },
  {
    name: "Omega-3 Fish Oil",
    dose: "3–4g EPA/DHA combined",
    timing: "With the largest meal of the day",
    purpose: "Anti-inflammatory. Tendon and joint health.",
    priority: "HIGH",
  },
  {
    name: "Magnesium Glycinate",
    dose: "300–400mg",
    timing: "Before bed",
    purpose: "Sleep quality, muscle recovery, nerve function",
    priority: "MEDIUM",
  },
  {
    name: "Vitamin D3 + K2",
    dose: "4000–5000 IU D3 + 100mcg K2",
    timing: "With a fatty meal",
    purpose: "Bone density, testosterone support, immune function",
    priority: "MEDIUM",
    note: "Most Bangaloreans are deficient despite the sun. Get levels tested if you haven't.",
  },
  {
    name: "Topical Diclofenac Gel",
    dose: "Apply to wrist and outer knee as needed",
    timing: "Post-workout or before bed",
    purpose: "Local anti-inflammatory without systemic NSAID effects",
    priority: "AS NEEDED",
    note: "Better than oral ibuprofen for localised tendon/joint issues. Use for the first 3–4 weeks.",
  },
];
