# Next Level — Native iOS App

Pure SwiftUI port of the PWA. HealthKit + SwiftData + Home Screen widget. Designed to be
side-loaded with a **free** Apple Developer account (7-day provisioning).

## One-time setup

1. **Install Xcode** from the Mac App Store (~12 GB).
2. Open Xcode once → accept license → let it install iOS components.
3. Xcode → **Settings → Accounts → +** → sign in with your normal Apple ID.
   That Apple ID *is* your free developer account. No signup, no payment.
4. `sudo xcode-select -s /Applications/Xcode.app` in Terminal.
5. Open `ios/NextLevel.xcodeproj`.
6. Select the **NextLevel** target → **Signing & Capabilities** tab:
   - Team: pick your personal team (your name).
   - If the bundle ID collides, change `com.ramanbamba.nextlevel` to anything unique
     (also update the App Group `group.com.…` in both entitlements files,
     `Models.swift`, `SharedStore.swift`, `NextLevelApp.swift`, and the widget).
   - Repeat team selection for the **NextLevelWidget** target.
7. Plug in your iPhone → unlock → "Trust this computer".
8. On the iPhone: **Settings → Privacy & Security → Developer Mode → On** (reboots once).
9. Pick your iPhone as the run destination in Xcode → press **▶ Run**.
10. First launch: iPhone **Settings → General → VPN & Device Management** → trust your
    developer certificate.

## The weekly re-sign ritual (free account)

The provisioning profile expires every **7 days**. The app will refuse to launch.

- **DO NOT delete the app** — that wipes your SwiftData workout history.
- Just plug the phone in, open Xcode, press ▶ Run. Certificate refreshes on top
  of the existing install; all data survives.

## Regenerating the project

The `.xcodeproj` is generated — never edit it by hand. After adding/removing Swift files:

```bash
cd ios && xcodegen generate
```

## Updating program data

The exercise/program data is exported from the web app's TypeScript source:

```bash
cd app && npx tsx scripts/exportProgramData.ts
```

This rewrites `ios/NextLevel/Resources/program.json`. One source of truth.

## Architecture

- `Models.swift` — SwiftData models (WorkoutSession, LoggedSet, SkipRecord); DB lives in the
  App Group container so widgets/watch can share it
- `ProgramData.swift` — Codable mirror of the web data layer + cycle/week/phase math
- `HealthKitManager.swift` — async/await singleton; reads steps/kcal/HR, writes workouts
- `SharedStore.swift` — App Group UserDefaults snapshot for the widget
- `NextLevelWidget/` — WidgetKit extension (small + medium home screen widgets)

## Phase 2 (later)

- Apple Watch companion target (flaky with free certs — deliberately deferred)
- Live Activity for in-session lock screen presence
- Bundled Syne/Epilogue fonts
