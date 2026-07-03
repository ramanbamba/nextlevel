import SwiftUI
import SwiftData

struct TodayView: View {
    @StateObject private var health = HealthKitManager.shared
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]
    @AppStorage("selectedTab") private var selectedTab = 0

    private var day: String { Program.day() }
    private var week: Int { Program.currentWeek() }
    private var phase: Int { Program.phase(forWeek: week) }
    private var doneToday: Bool {
        sessions.first.map { Calendar.current.isDateInToday($0.date) } ?? false
    }

    private var daysIntoProgram: Int {
        guard let start = AppState.programStartDate else { return 0 }
        let cal = Calendar.current
        return max(0, cal.dateComponents([.day], from: cal.startOfDay(for: start), to: cal.startOfDay(for: .now)).day ?? 0)
    }
    private var programComplete: Bool { daysIntoProgram >= 56 }

    private var dayIcon: String {
        switch day {
        case "push":   return "dumbbell.fill"
        case "pull":   return "figure.strengthtraining.traditional"
        case "legs":   return "figure.cross.training"
        case "cardio": return "figure.walk.motion"
        default:       return "moon.zzz.fill"
        }
    }
    private var dayColor: Color {
        doneToday ? Theme.green : day == "rest" ? Theme.muted : day == "cardio" ? Theme.green : Theme.lime
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {

                    // ── Header: phase arc + headline ─────────────────────
                    VStack(alignment: .leading, spacing: 12) {
                        VStack(alignment: .leading, spacing: 5) {
                            HStack(spacing: 3) {
                                ForEach(1...8, id: \.self) { w in
                                    Capsule()
                                        .fill(w < week ? Theme.lime.opacity(0.4) : w == week ? Theme.lime : Theme.surface2)
                                        .frame(height: w == week ? 6 : 4)
                                        .shadow(color: w == week ? Theme.lime.opacity(0.5) : .clear, radius: 4)
                                }
                            }
                            HStack(spacing: 6) {
                                Text("WEEK \(week)")
                                    .font(.body(10, weight: .bold)).tracking(1.5).foregroundStyle(Theme.lime)
                                Text("·")
                                    .font(.body(10)).foregroundStyle(Theme.muted)
                                Text(phaseLabel.uppercased())
                                    .font(.body(10, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
                            }
                        }
                        Text(headline)
                            .font(.heading(36)).foregroundStyle(Theme.text)
                            .lineSpacing(-2)

                        // Habit loop: streak + earned identity
                        HStack(spacing: 10) {
                            let streak = HabitEngine.showUpStreak(sessions: sessions, startDate: AppState.programStartDate)
                            if streak > 0 {
                                HStack(spacing: 4) {
                                    Image(systemName: "flame.fill")
                                        .font(.system(size: 11, weight: .bold)).foregroundStyle(Theme.orange)
                                    Text("\(streak)")
                                        .font(.system(size: 13, weight: .heavy, design: .rounded))
                                        .foregroundStyle(Theme.text)
                                }
                                .padding(.horizontal, 10).padding(.vertical, 5)
                                .background(Theme.surface).clipShape(Capsule())
                                .overlay(Capsule().stroke(Theme.orange.opacity(0.35), lineWidth: 1))
                            }
                            if let title = HabitEngine.currentTitle(sessionCount: sessions.count) {
                                HStack(spacing: 5) {
                                    Image(systemName: title.icon)
                                        .font(.system(size: 10, weight: .bold)).foregroundStyle(Theme.lime)
                                    Text(title.name)
                                        .font(.body(11, weight: .bold)).foregroundStyle(Theme.lime)
                                }
                                .padding(.horizontal, 10).padding(.vertical, 5)
                                .background(Theme.surface).clipShape(Capsule())
                                .overlay(Capsule().stroke(Theme.lime.opacity(0.3), lineWidth: 1))
                            }
                            if let next = HabitEngine.nextTitle(sessionCount: sessions.count) {
                                Text("\(next.threshold - sessions.count) to \(next.name)")
                                    .font(.body(10, weight: .semibold)).foregroundStyle(Theme.muted)
                            }
                            Spacer()
                        }
                    }
                    .padding(.top, 8)

                    // ── Hero: today as an object ─────────────────────────
                    HStack(spacing: 20) {
                        ZStack {
                            Circle().stroke(Theme.surface2, lineWidth: 8)
                            Circle()
                                .trim(from: 0, to: doneToday ? 1 : 0.001)
                                .stroke(Theme.green, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                                .rotationEffect(.degrees(-90))
                                .animation(.spring(duration: 0.8), value: doneToday)
                            Image(systemName: doneToday ? "checkmark" : dayIcon)
                                .font(.system(size: 38, weight: .bold))
                                .foregroundStyle(dayColor)
                                .shadow(color: dayColor.opacity(day == "rest" ? 0 : 0.55), radius: 14)
                                .contentTransition(.symbolEffect(.replace))
                        }
                        .frame(width: 108, height: 108)

                        VStack(alignment: .leading, spacing: 6) {
                            Text(day.uppercased())
                                .font(.heading(26)).foregroundStyle(dayColor)
                            Text(subline)
                                .font(.body(13)).foregroundStyle(Theme.muted)
                                .fixedSize(horizontal: false, vertical: true)
                            if !doneToday && day != "rest" {
                                Button {
                                    selectedTab = 1
                                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                                } label: {
                                    Label("Start", systemImage: "play.fill")
                                        .font(.body(13, weight: .bold))
                                        .foregroundStyle(Theme.bg)
                                        .padding(.horizontal, 16).padding(.vertical, 8)
                                        .background(Theme.lime)
                                        .clipShape(Capsule())
                                }
                                .buttonStyle(PressScale())
                            }
                        }
                        Spacer()
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .card()

                    // ── Body telemetry rings ─────────────────────────────
                    HStack(spacing: 14) {
                        ring(value: Double(health.todaySteps), goal: 8000,
                             icon: "figure.walk", color: Theme.green,
                             label: "\(health.todaySteps)")
                        ring(value: health.todayActiveKcal, goal: 500,
                             icon: "flame.fill", color: Theme.orange,
                             label: "\(Int(health.todayActiveKcal))")
                        ZStack {
                            Circle().stroke(Theme.surface2, lineWidth: 6)
                            VStack(spacing: 1) {
                                Image(systemName: "heart.fill")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundStyle(Theme.red)
                                    .symbolEffect(.pulse, options: .repeating, isActive: health.latestHeartRate > 0)
                                Text(health.latestHeartRate > 0 ? "\(Int(health.latestHeartRate))" : "—")
                                    .font(.system(size: 16, weight: .heavy, design: .rounded))
                                    .foregroundStyle(Theme.text)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .aspectRatio(1, contentMode: .fit)
                    }
                    .padding(.horizontal, 6)

                    // ── HRV readiness banner ─────────────────────────────
                    if health.readiness != .unknown {
                        ReadinessBanner(level: health.readiness, hrv: health.hrv)
                    }

                    // Recovery line: sleep · resting HR · weight trend → 75
                    if health.sleepHoursLastNight > 0 || health.restingHeartRate > 0 || health.bodyMassKg > 0 {
                        HStack(spacing: 0) {
                            if health.sleepHoursLastNight > 0 {
                                recoveryItem(icon: "bed.double.fill",
                                             value: sleepString,
                                             tint: health.sleepHoursLastNight >= 7 ? Theme.green : Theme.orange)
                            }
                            if health.restingHeartRate > 0 {
                                recoveryItem(icon: "heart.text.square.fill",
                                             value: "\(Int(health.restingHeartRate)) rhr",
                                             tint: Theme.red.opacity(0.85))
                            }
                            if health.bodyMassKg > 0 {
                                let display = health.weight7dAvgKg > 0
                                    ? String(format: "%.1f avg → 75", health.weight7dAvgKg)
                                    : String(format: "%.1f → 75", health.bodyMassKg)
                                recoveryItem(icon: "scalemass.fill",
                                             value: display,
                                             tint: Theme.blue)
                            }
                        }
                        .padding(.vertical, 10)
                        .background(Theme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.border, lineWidth: 1))
                    }

                    // ── Training form guide ──────────────────────────────
                    HabitCalendar(sessions: sessions, startDate: AppState.programStartDate)

                    // Re-sign warning (cert expires in ≤ 3 days)
                    let days = AppState.daysUntilExpiry
                    if days <= 3 {
                        ResignBanner(daysLeft: days)
                    }

                    // ── Daily rituals: rehab + supplement stack ──────────
                    DailyRehabCard()
                    SupplementChecklist(isTrainingDay: day != "rest", sessionDoneToday: doneToday)

                    // ── Rest day: week summary + next session preview ─────
                    if day == "rest" {
                        RestDayPanel(sessions: sessions, week: week)
                    }

                    // ── Today's workout ──────────────────────────────────
                    if day != "rest" && !doneToday {
                        VStack(alignment: .leading, spacing: 0) {
                            HStack {
                                Text("TODAY'S SESSION")
                                    .font(.body(10, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                                Spacer()
                                Text("\(Program.exercises(for: day).count) exercises")
                                    .font(.body(10, weight: .semibold)).foregroundStyle(Theme.muted)
                            }
                            .padding(.horizontal, 16).padding(.top, 14).padding(.bottom, 10)

                            ForEach(Array(Program.exercises(for: day).enumerated()), id: \.element.id) { i, ex in
                                let prog = Program.progression(for: ex, week: week)
                                HStack(spacing: 14) {
                                    Text("\(i + 1)")
                                        .font(.system(size: 13, weight: .heavy, design: .rounded))
                                        .foregroundStyle(Theme.muted)
                                        .frame(width: 22)
                                    Text(ex.name)
                                        .font(.body(15, weight: .semibold)).foregroundStyle(Theme.text)
                                        .lineLimit(1)
                                    Spacer()
                                    if ex.gripNote != nil {
                                        Image(systemName: "hand.raised.fill")
                                            .font(.system(size: 11)).foregroundStyle(Theme.orange.opacity(0.8))
                                    }
                                    Text("\(prog.sets)×\(prog.reps)")
                                        .font(.system(size: 15, weight: .heavy, design: .rounded))
                                        .foregroundStyle(Theme.lime)
                                }
                                .padding(.horizontal, 16).padding(.vertical, 11)
                                if i < Program.exercises(for: day).count - 1 {
                                    Rectangle().fill(Theme.border.opacity(0.5)).frame(height: 1)
                                        .padding(.leading, 52)
                                }
                            }

                            Color.clear.frame(height: 6)
                        }
                        .background(Theme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 20))
                        .overlay(RoundedRectangle(cornerRadius: 20).stroke(Theme.border, lineWidth: 1))
                    }

                    // ── Week 8 program completion ─────────────────────────
                    if programComplete {
                        ProgramCompleteCard()
                    }

                    // ── Constraints as glyph chips ───────────────────────
                    HStack(spacing: 10) {
                        chip(icon: "hand.raised.fill", text: "Neutral grip", color: Theme.orange)
                        chip(icon: "link", text: "Straps on pulls", color: Theme.orange)
                        chip(icon: "gauge.with.needle.fill", text: "Pain ≤ 3", color: Theme.red)
                    }

                    if !AppState.whyAnchor.isEmpty {
                        HStack(spacing: 10) {
                            Image(systemName: "anchor").font(.system(size: 13)).foregroundStyle(Theme.lime.opacity(0.7))
                            Text("\u{201C}\(AppState.whyAnchor)\u{201D}")
                                .font(.body(13)).italic().foregroundStyle(Theme.muted)
                        }
                        .padding(.horizontal, 4)
                    }
                }
                .padding(16)
            }
            .background(Theme.bg)
            .navigationTitle("Today")
            .toolbarTitleDisplayMode(.inline)
        }
        .task {
            await health.requestAuthorization()
            publishWidgetSnapshot()
            NotificationManager.scheduleAll()
        }
        .refreshable {
            await health.refreshToday()
            publishWidgetSnapshot()
        }
    }

    // MARK: - Pieces

    private func ring(value: Double, goal: Double, icon: String, color: Color, label: String) -> some View {
        let progress = min(value / goal, 1)
        return ZStack {
            Circle().stroke(Theme.surface2, lineWidth: 6)
            Circle()
                .trim(from: 0, to: max(progress, 0.015))
                .stroke(color, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.spring(duration: 0.9), value: progress)
            VStack(spacing: 1) {
                Image(systemName: icon)
                    .font(.system(size: 13, weight: .bold)).foregroundStyle(color)
                Text(label)
                    .font(.system(size: 15, weight: .heavy, design: .rounded))
                    .foregroundStyle(Theme.text)
                    .contentTransition(.numericText())
            }
        }
        .frame(maxWidth: .infinity)
        .aspectRatio(1, contentMode: .fit)
    }

    private var sleepString: String {
        let h = Int(health.sleepHoursLastNight)
        let m = Int((health.sleepHoursLastNight - Double(h)) * 60)
        return "\(h)h \(m)m"
    }

    private func recoveryItem(icon: String, value: String, tint: Color) -> some View {
        HStack(spacing: 5) {
            Image(systemName: icon).font(.system(size: 11, weight: .bold)).foregroundStyle(tint)
            Text(value)
                .font(.system(size: 13, weight: .bold, design: .rounded))
                .foregroundStyle(Theme.text)
                .lineLimit(1).minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity)
    }

    private func chip(icon: String, text: String, color: Color) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon).font(.system(size: 11, weight: .bold)).foregroundStyle(color)
            Text(text).font(.body(11, weight: .semibold)).foregroundStyle(Theme.muted)
        }
        .padding(.horizontal, 11).padding(.vertical, 8)
        .background(Theme.surface)
        .clipShape(Capsule())
        .overlay(Capsule().stroke(Theme.border, lineWidth: 1))
        .frame(maxWidth: .infinity)
    }

    private var phaseLabel: String {
        switch phase {
        case 1: return "Phase 1 — Reactivation"
        case 2: return "Phase 2 — Volume"
        case 3: return "Phase 3 — Strength"
        case 4: return "Phase 4 — Peak"
        default: return "Phase \(phase)"
        }
    }

    private var headline: String {
        switch day {
        case "push": return "Push Day,\nthe athlete."
        case "pull": return "Pull Day.\nStraps on."
        case "legs": return "Legs.\nSlow negatives."
        case "cardio": return "Incline walk.\nShort strides."
        default: return "Rest.\nEarn it back."
        }
    }

    private var subline: String {
        if doneToday { return "Session banked. Recovery mode." }
        switch day {
        case "rest": return "Rehab, protein, sleep. That's the program."
        case "cardio": return "Week \(week) target loaded. No long strides."
        default: return "\(Program.exercises(for: day).count) exercises · Week \(week) targets"
        }
    }

    private func publishWidgetSnapshot() {
        let cal = Calendar.current
        let setsToday = sessions
            .filter { cal.isDateInToday($0.date) }
            .reduce(0) { $0 + $1.sets.count }

        // Sessions + volume inside the current program week (cycle-based, not calendar week)
        var sessionsThisWeek = 0
        var volumeThisWeek = 0.0
        if let start = AppState.programStartDate {
            let weekStart = cal.date(byAdding: .day, value: (week - 1) * 7, to: cal.startOfDay(for: start))!
            let inWeek = sessions.filter { $0.date >= weekStart }
            sessionsThisWeek = Set(inWeek.map { cal.startOfDay(for: $0.date) }).count
            volumeThisWeek = inWeek.reduce(0) { $0 + $1.totalVolumeKg }
        }

        let rehabKey = "rehab-" + cal.startOfDay(for: .now).formatted(.iso8601.year().month().day())
        let rehabDone = (AppState.defaults.stringArray(forKey: rehabKey)?.count ?? 0) >= Program.bundle.morningRehab.count
        let streak = HabitEngine.showUpStreak(sessions: sessions, startDate: AppState.programStartDate)
        let identityTitle = HabitEngine.currentTitle(sessionCount: sessions.count)?.name

        SharedStore.write(WidgetSnapshot(
            todayDay: day, week: week, phase: phase,
            phaseLabel: Program.phaseLabels[phase] ?? "",
            setsLoggedToday: setsToday, sessionDoneToday: doneToday,
            streakWeeks: streak,
            sessionsThisWeek: sessionsThisWeek,
            rehabDoneToday: rehabDone,
            volumeThisWeekKg: Int(volumeThisWeek),
            steps: health.todaySteps,
            activeKcal: Int(health.todayActiveKcal),
            healthAsOf: .now,
            streak: streak,
            identityTitle: identityTitle,
            hrv: health.hrv > 0 ? health.hrv : nil,
            readiness: health.readiness != .unknown ? health.readiness.rawValue : nil,
            weightKg: health.bodyMassKg > 0 ? health.bodyMassKg : nil,
            weight7dAvgKg: health.weight7dAvgKg > 0 ? health.weight7dAvgKg : nil
        ))
    }
}

// MARK: - Program completion card

struct ProgramCompleteCard: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Image(systemName: "trophy.fill")
                    .font(.system(size: 22, weight: .bold)).foregroundStyle(Theme.lime)
                    .frame(width: 44, height: 44)
                    .background(Theme.lime.opacity(0.12)).clipShape(Circle())
                VStack(alignment: .leading, spacing: 3) {
                    Text("8 weeks. Done.")
                        .font(.body(16, weight: .bold)).foregroundStyle(Theme.text)
                    Text("You followed the protocol.")
                        .font(.body(13)).foregroundStyle(Theme.muted)
                }
                Spacer()
            }
            Text("Book the Dr. Naveen appointment. That was the deal at Week 8 — you said you would. Schedule it today, not when you feel 100%.")
                .font(.body(13)).foregroundStyle(Theme.muted)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(16)
        .background(Theme.lime.opacity(0.07))
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.lime.opacity(0.25), lineWidth: 1.5))
    }
}

// MARK: - Rest day panel

struct RestDayPanel: View {
    let sessions: [WorkoutSession]
    let week: Int

    private var cal: Calendar { .current }

    private var thisWeekSessions: Int {
        guard let start = AppState.programStartDate else { return 0 }
        let wStart = cal.date(byAdding: .day, value: (week - 1) * 7, to: cal.startOfDay(for: start))!
        return Set(sessions.filter { $0.date >= wStart }.map { cal.startOfDay(for: $0.date) }).count
    }

    private var thisWeekTrainingDays: Int {
        guard let start = AppState.programStartDate else { return 0 }
        let wStart = cal.date(byAdding: .day, value: (week - 1) * 7, to: cal.startOfDay(for: start))!
        return (0..<7).compactMap { cal.date(byAdding: .day, value: $0, to: wStart) }
            .filter { ["push","pull","legs","cardio"].contains(Program.day(for: $0)) }.count
    }

    private var thisWeekVolume: Double {
        guard let start = AppState.programStartDate else { return 0 }
        let wStart = cal.date(byAdding: .day, value: (week - 1) * 7, to: cal.startOfDay(for: start))!
        return sessions.filter { $0.date >= wStart }.reduce(0) { $0 + $1.totalVolumeKg }
    }

    private var nextTrainingDay: String {
        let cal = Calendar.current
        var cursor = cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: .now))!
        for _ in 0..<7 {
            let d = Program.day(for: cursor)
            if ["push","pull","legs","cardio"].contains(d) { return d }
            cursor = cal.date(byAdding: .day, value: 1, to: cursor)!
        }
        return "rest"
    }

    private var daysUntilNext: Int {
        let cal = Calendar.current
        var cursor = cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: .now))!
        for i in 1...7 {
            if ["push","pull","legs","cardio"].contains(Program.day(for: cursor)) { return i }
            cursor = cal.date(byAdding: .day, value: 1, to: cursor)!
        }
        return 1
    }

    var body: some View {
        let done = thisWeekSessions
        let total = thisWeekTrainingDays
        let next = nextTrainingDay
        let nextLabel = next == "push" ? "Push Day" : next == "pull" ? "Pull Day" :
                        next == "legs" ? "Legs Day" : next == "cardio" ? "Cardio" : "Rest"
        let nextIcon = next == "push" ? "dumbbell.fill" : next == "pull" ? "figure.strengthtraining.traditional" :
                       next == "legs" ? "figure.cross.training" : "figure.walk.motion"
        let daysLabel = daysUntilNext == 1 ? "Tomorrow" : "In \(daysUntilNext) days"

        VStack(alignment: .leading, spacing: 0) {
            // Coach recovery note
            HStack(spacing: 12) {
                Image(systemName: "moon.stars.fill")
                    .font(.system(size: 18, weight: .bold)).foregroundStyle(Theme.blue)
                    .frame(width: 36, height: 36)
                    .background(Theme.blue.opacity(0.12)).clipShape(Circle())

                VStack(alignment: .leading, spacing: 3) {
                    Text("Recovery")
                        .font(.body(14, weight: .bold)).foregroundStyle(Theme.text)
                    Text(CoachVoice.restDayNote(sessionsThisWeek: done,
                                                trainingDaysThisWeek: total,
                                                nextDay: next))
                        .font(.body(12)).foregroundStyle(Theme.muted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding(14)

            Rectangle().fill(Theme.border.opacity(0.5)).frame(height: 1)

            // Week progress + next session
            HStack(spacing: 0) {
                // This week
                VStack(spacing: 4) {
                    Text("\(done)/\(total)")
                        .font(.system(size: 20, weight: .heavy, design: .rounded))
                        .foregroundStyle(done == total && total > 0 ? Theme.green : Theme.text)
                    Text("THIS WEEK")
                        .font(.body(9, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
                }
                .frame(maxWidth: .infinity)

                Rectangle().fill(Theme.border.opacity(0.5)).frame(width: 1, height: 36)

                // Volume this week
                VStack(spacing: 4) {
                    Text("\(Int(thisWeekVolume)) kg")
                        .font(.system(size: 20, weight: .heavy, design: .rounded)).foregroundStyle(Theme.text)
                    Text("VOLUME")
                        .font(.body(9, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
                }
                .frame(maxWidth: .infinity)

                Rectangle().fill(Theme.border.opacity(0.5)).frame(width: 1, height: 36)

                // Next session
                VStack(spacing: 4) {
                    HStack(spacing: 4) {
                        Image(systemName: nextIcon)
                            .font(.system(size: 11, weight: .bold)).foregroundStyle(Theme.lime)
                        Text(nextLabel)
                            .font(.system(size: 13, weight: .heavy, design: .rounded)).foregroundStyle(Theme.lime)
                    }
                    Text(daysLabel.uppercased())
                        .font(.body(9, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
                }
                .frame(maxWidth: .infinity)
            }
            .padding(.vertical, 14)
        }
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.border, lineWidth: 1))
    }
}

// MARK: - Training form guide + expandable 8-week grid

struct HabitCalendar: View {
    let sessions: [WorkoutSession]
    let startDate: Date?

    @State private var expanded = false

    private var trainedSet: Set<Date> {
        Set(sessions.map { Calendar.current.startOfDay(for: $0.date) })
    }

    private var streak: Int {
        HabitEngine.showUpStreak(sessions: sessions, startDate: startDate)
    }

    // Last 5 scheduled training days (not rest), ending at today.
    // Same pattern as a football form guide — recent results only.
    private var formSlots: [(date: Date, dayType: String)] {
        guard let start = startDate else { return [] }
        let cal = Calendar.current
        let today = cal.startOfDay(for: .now)
        let programStart = cal.startOfDay(for: start)
        var slots: [(Date, String)] = []
        var cursor = today
        while slots.count < 5 && cursor >= programStart {
            let dt = Program.day(for: cursor)
            if dt != "rest" { slots.insert((cursor, dt), at: 0) }
            cursor = cal.date(byAdding: .day, value: -1, to: cursor)!
        }
        return slots
    }

    var body: some View {
        let cal = Calendar.current
        let today = cal.startOfDay(for: .now)
        let trained = trainedSet
        let currentWeek = Program.currentWeek()
        let slots = formSlots

        VStack(alignment: .leading, spacing: 12) {
            // ── Header ────────────────────────────────────────────────────
            HStack(spacing: 8) {
                if streak > 0 {
                    HStack(spacing: 4) {
                        Image(systemName: "flame.fill")
                            .font(.system(size: 10, weight: .bold)).foregroundStyle(Theme.orange)
                        Text("\(streak) streak")
                            .font(.body(11, weight: .bold)).foregroundStyle(Theme.text)
                    }
                    .padding(.horizontal, 9).padding(.vertical, 4)
                    .background(Theme.surface2).clipShape(Capsule())
                }
                Spacer()
                Text("W\(currentWeek) OF 8")
                    .font(.body(10, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
                Button {
                    withAnimation(.spring(duration: 0.35)) { expanded.toggle() }
                } label: {
                    Image(systemName: expanded ? "chevron.up" : "chevron.down")
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(Theme.muted)
                        .frame(width: 28, height: 28)
                        .background(Theme.surface2)
                        .clipShape(Circle())
                }
                .buttonStyle(PressScale())
            }

            // ── Form guide: last 5 training days ─────────────────────────
            if !slots.isEmpty {
                HStack(spacing: 6) {
                    ForEach(slots, id: \.date) { slot in
                        let isToday = slot.date == today
                        let didTrain = trained.contains(slot.date)
                        VStack(spacing: 5) {
                            ZStack {
                                Circle()
                                    .fill(didTrain ? Theme.lime
                                          : isToday ? Color.clear
                                          : Theme.orange.opacity(0.22))
                                    .frame(height: 32)
                                if isToday {
                                    Circle()
                                        .strokeBorder(didTrain ? Theme.green.opacity(0.6) : Theme.lime,
                                                      lineWidth: 2)
                                        .frame(height: 32)
                                }
                                if didTrain {
                                    Image(systemName: "checkmark")
                                        .font(.system(size: 10, weight: .heavy))
                                        .foregroundStyle(Theme.bg)
                                } else if !isToday {
                                    Image(systemName: "xmark")
                                        .font(.system(size: 8, weight: .heavy))
                                        .foregroundStyle(Theme.orange.opacity(0.55))
                                }
                            }
                            Text(formLabel(slot.dayType))
                                .font(.system(size: 8, weight: .bold)).tracking(0.3)
                                .foregroundStyle(isToday ? Theme.lime
                                                 : didTrain ? Theme.lime.opacity(0.6)
                                                 : Theme.muted.opacity(0.45))
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            } else {
                Text("Start your first session to build the form guide.")
                    .font(.body(12)).foregroundStyle(Theme.muted)
            }

            // ── Expanded: full 8-week program grid ───────────────────────
            if expanded {
                Rectangle().fill(Theme.border.opacity(0.5)).frame(height: 1)

                VStack(spacing: 5) {
                    ForEach(0..<8, id: \.self) { weekIdx in
                        HStack(spacing: 4) {
                            Text("W\(weekIdx + 1)")
                                .font(.system(size: 9, weight: .heavy, design: .rounded))
                                .foregroundStyle((weekIdx + 1) == currentWeek
                                                 ? Theme.lime : Theme.muted.opacity(0.35))
                                .frame(width: 20, alignment: .leading)

                            ForEach(0..<7, id: \.self) { dayIdx in
                                let date: Date? = startDate.flatMap {
                                    cal.date(byAdding: .day, value: weekIdx * 7 + dayIdx,
                                             to: cal.startOfDay(for: $0))
                                }
                                let isToday2   = date.map { $0 == today } ?? false
                                let isFuture   = date.map { $0 > today }  ?? true
                                let didTrain2  = date.map { trained.contains($0) } ?? false
                                let dayType    = date.map { Program.day(for: $0) } ?? "rest"
                                let isTraining = dayType != "rest"

                                Circle()
                                    .fill(gridDot(isFuture: isFuture, isToday: isToday2,
                                                  isTraining: isTraining, didTrain: didTrain2))
                                    .overlay {
                                        if isToday2 {
                                            Circle().strokeBorder(
                                                isTraining && !didTrain2 ? Theme.lime : Theme.muted.opacity(0.4),
                                                lineWidth: 1.5)
                                        }
                                    }
                                    .aspectRatio(1, contentMode: .fit)
                                    .frame(maxWidth: .infinity)
                            }
                        }
                    }
                }
            }
        }
        .padding(14)
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.border, lineWidth: 1))
    }

    private func formLabel(_ dayType: String) -> String {
        switch dayType {
        case "push":   return "PUSH"
        case "pull":   return "PULL"
        case "legs":   return "LEGS"
        case "cardio": return "WALK"
        default:       return ""
        }
    }

    private func gridDot(isFuture: Bool, isToday: Bool, isTraining: Bool, didTrain: Bool) -> Color {
        if didTrain    { return Theme.lime }
        if !isTraining { return Theme.surface2.opacity(0.45) }
        if isFuture || isToday { return .clear }
        return Theme.orange.opacity(0.25)
    }
}

// MARK: - HRV Readiness banner

struct ReadinessBanner: View {
    let level: HealthKitManager.ReadinessLevel
    let hrv: Double

    private var config: (label: String, sub: String, color: Color, icon: String) {
        switch level {
        case .go:
            return ("Go hard.", hrv > 0 ? "HRV \(Int(hrv)) ms — recovered" : "Recovered", Theme.green, "bolt.circle.fill")
        case .moderate:
            return ("Moderate load.", hrv > 0 ? "HRV \(Int(hrv)) ms — slightly suppressed" : "Slightly suppressed", Theme.orange, "minus.circle.fill")
        case .recover:
            return ("Recover today.", hrv > 0 ? "HRV \(Int(hrv)) ms — back off" : "Poor recovery signal", Theme.red, "arrow.down.circle.fill")
        case .unknown:
            return ("", "", Theme.muted, "")
        }
    }

    var body: some View {
        let c = config
        HStack(spacing: 12) {
            Image(systemName: c.icon)
                .font(.system(size: 20, weight: .bold)).foregroundStyle(c.color)
            VStack(alignment: .leading, spacing: 2) {
                Text(c.label)
                    .font(.body(14, weight: .bold)).foregroundStyle(Theme.text)
                Text(c.sub)
                    .font(.body(12)).foregroundStyle(Theme.muted)
            }
            Spacer()
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
        .background(c.color.opacity(0.08))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(c.color.opacity(0.25), lineWidth: 1))
    }
}

// MARK: - Re-sign countdown banner

struct ResignBanner: View {
    let daysLeft: Int

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: daysLeft == 0 ? "exclamationmark.triangle.fill" : "key.fill")
                .font(.system(size: 16, weight: .bold))
                .foregroundStyle(daysLeft == 0 ? Theme.red : Theme.orange)
            VStack(alignment: .leading, spacing: 2) {
                Text(daysLeft == 0 ? "Re-sign today — cert expired" : "Re-sign in \(daysLeft) day\(daysLeft == 1 ? "" : "s")")
                    .font(.body(13, weight: .bold))
                    .foregroundStyle(daysLeft == 0 ? Theme.red : Theme.text)
                Text("Plug in → Xcode → Cmd+R. Never delete the app.")
                    .font(.body(11)).foregroundStyle(Theme.muted)
            }
            Spacer()
        }
        .padding(.horizontal, 14).padding(.vertical, 10)
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(
            daysLeft == 0 ? Theme.red.opacity(0.4) : Theme.orange.opacity(0.3), lineWidth: 1))
    }
}
