# Next Level — Injury-Aware AI Fitness Coach

A personal coaching system, not a fitness app. Next Level encodes a real coaching protocol — an 8-week return-to-training program with hard medical constraints — into a coaching engine that adapts every workout, rep scheme, and recovery ritual to the athlete's current state. Built as a mobile-first PWA with a native iOS + watchOS companion.

> **Status:** in daily production use by one athlete (its designer). Built solo, end-to-end, with an AI-native workflow (Claude Code). Not a template — a demonstration of how deeply a personal coaching product can be personalized when one person owns product, design, and code.

## Why it exists

Generic fitness apps optimize for engagement. This one optimizes for a single user's outcomes under real constraints: prior injuries that rule out specific movement patterns, a progressive rehab protocol that must run alongside training, and a coach's voice that pushes without prescribing something harmful. Every screen exists because a coaching session said it should.

## What's interesting here

- **Constraint-aware exercise engine** — every exercise carries injury-constraint metadata; substitutions are deterministic, not suggestions. The program can never schedule a movement the athlete's constraints forbid.
- **Coach voice system** (`coachVoice.ts` / `CoachVoice.swift`) — context-aware coaching lines driven by day type, streaks, and check-in state. Personality as a data model.
- **8-week periodized program as data** — the entire mesocycle (progressions, deloads, rehab rituals) is declarative JSON, rendered live at the gym.
- **Habit engine + check-ins** — daily readiness modal adapts the session; streaks and completion states persist locally (Zustand slices → localStorage). No backend, no account, no data leaves the device.
- **Native companion** — SwiftUI iOS app with HealthKit integration, watchOS app, and Live Activities for between-set timers.

## Stack

| Surface | Tech |
|---|---|
| PWA (primary) | Next.js (App Router) · TypeScript · Tailwind v4 · Framer Motion · Zustand |
| iOS / watchOS | SwiftUI · HealthKit · Live Activities · XcodeGen |
| Deploy | Vercel (PWA), personal provisioning (iOS) |

## Repo layout

```
app/   # Next.js PWA — the daily coach (start here)
ios/   # SwiftUI iOS + watchOS companion
```

### Run the PWA

```bash
cd app && npm install && npm run dev
```

### Build the iOS app

```bash
cd ios && xcodegen generate && open NextLevel.xcodeproj
```

*Personal medical details have been generalized in this public release; the constraint engine and program structure are unchanged.*

## License

MIT
