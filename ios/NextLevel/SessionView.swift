import SwiftUI
import SwiftData

struct SessionView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]

    @State private var active: WorkoutSession?
    @State private var startedAt: Date = .now
    @State private var exIndex = 0
    @State private var weight: Double = 10
    @State private var reps: Int = 10
    @State private var pain: Int = 0
    @State private var showFinished = false
    @State private var restEndsAt: Date?
    @State private var restTotal: TimeInterval = 90
    @State private var justLogged = false
    @State private var showWarmup = false
    @State private var showPainProtocol = false
    @State private var lastUsedWeight: Double? = nil     // previous session's weight for this exercise
    @State private var isExerciseTransitionRest = false  // true = rest before next exercise

    // Prefill and capture the previous weight for the delta hint.
    private func prefill(_ ex: Exercise) {
        let lastSet = sessions
            .flatMap { $0.sets }
            .filter { $0.exerciseId == ex.id }
            .max(by: { $0.timestamp < $1.timestamp })
        if let lastSet {
            weight = lastSet.weight
            reps = lastSet.reps
            lastUsedWeight = lastSet.weight
        } else {
            lastUsedWeight = nil
        }
    }

    @State private var dayOverride: String?
    @State private var ignoreDoneToday = false

    private var scheduledDay: String { Program.day() }
    private var day: String { dayOverride ?? scheduledDay }
    private var week: Int { Program.currentWeek() }
    private var exercises: [Exercise] { Program.exercises(for: day) }
    private var doneToday: Bool {
        guard !ignoreDoneToday else { return false }
        return sessions.first.map { Calendar.current.isDateInToday($0.date) } ?? false
    }
    private var phaseLabel: String {
        switch Program.phase(forWeek: week) {
        case 1: return "Reactivation"
        case 2: return "Volume"
        case 3: return "Strength"
        default: return "Peak"
        }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                Theme.bg.ignoresSafeArea()
                if let session = active {
                    if showFinished { summaryView(session) } else { focusView(session) }
                } else {
                    preSessionView
                }
            }
            .navigationTitle("Train")
            .toolbarTitleDisplayMode(.inline)
            .fullScreenCover(isPresented: $showWarmup) {
                WarmupView(day: day, phase: "pre") { showWarmup = false }
            }
            .onChange(of: exIndex) { _, newIndex in
                if newIndex < exercises.count { prefill(exercises[newIndex]) }
            }
            .onChange(of: active != nil) { _, started in
                if started, !exercises.isEmpty { prefill(exercises[0]) }
            }
            .overlay {
                if showPainProtocol {
                    PainProtocolModal(
                        onRest: {
                            restTotal = 120
                            restEndsAt = Date.now.addingTimeInterval(120)
                            showPainProtocol = false
                        },
                        onAcknowledge: { showPainProtocol = false }
                    )
                }
            }
        }
    }

    // MARK: - Pre session (with day override)

    private func dayIcon(_ d: String) -> String {
        switch d {
        case "push": return "dumbbell.fill"
        case "pull": return "figure.strengthtraining.traditional"
        case "legs": return "figure.cross.training"
        case "cardio": return "figure.walk.motion"
        default: return "moon.zzz.fill"
        }
    }

    private var preSessionView: some View {
        VStack(spacing: 20) {
            Spacer()

            Image(systemName: doneToday ? "checkmark.seal.fill" : dayIcon(day))
                .font(.system(size: 44, weight: .bold))
                .foregroundStyle(doneToday ? Theme.green : day == "rest" ? Theme.muted : Theme.lime)
                .shadow(color: doneToday ? Theme.green.opacity(0.45) : day == "rest" ? .clear : Theme.lime.opacity(0.5), radius: 14)
                .contentTransition(.symbolEffect(.replace))

            Text(doneToday ? "Done." : day.uppercased())
                .font(.heading(40))
                .foregroundStyle(doneToday ? Theme.green : day == "rest" ? Theme.muted : Theme.lime)
                .contentTransition(.opacity)

            if day == "rest" {
                Text("No session scheduled. Recovery is the program today.")
                    .font(.body(14)).foregroundStyle(Theme.muted)
            } else {
                Text(CoachVoice.preSession(day: day, week: week))
                    .font(.body(14)).foregroundStyle(Theme.muted)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 8)
                Text("\(exercises.count) exercises · Week \(week) · \(phaseLabel)")
                    .font(.body(11, weight: .semibold)).foregroundStyle(Theme.muted.opacity(0.6))
                if dayOverride != nil && dayOverride != scheduledDay {
                    Label("Off-plan: \(scheduledDay.capitalized) was scheduled", systemImage: "arrow.triangle.swap")
                        .font(.body(12, weight: .semibold)).foregroundStyle(Theme.orange)
                }
            }

            if day != "rest" {
                if doneToday {
                    // Session already banked today — show summary + escape hatch
                    VStack(spacing: 8) {
                        if let last = sessions.first {
                            Text("\(Int(last.totalVolumeKg)) kg · \(last.sets.count) sets · \(last.durationMinutes) min")
                                .font(.body(14, weight: .semibold)).foregroundStyle(Theme.muted)
                        }
                        Text(CoachVoice.finale(day: day, week: week,
                                               mood: sessions.first?.mood ?? "",
                                               volume: sessions.first?.totalVolumeKg ?? 0))
                            .font(.body(13)).italic().foregroundStyle(Theme.muted.opacity(0.7))
                            .multilineTextAlignment(.center).padding(.horizontal, 8)
                    }
                    .padding(.horizontal, 24)

                    Button { withAnimation(.spring(duration: 0.3)) { ignoreDoneToday = true } } label: {
                        Text("Train Again Anyway")
                            .font(.body(13, weight: .semibold))
                            .foregroundStyle(Theme.muted)
                            .padding(.horizontal, 22).padding(.vertical, 12)
                            .background(Theme.surface)
                            .clipShape(Capsule())
                            .overlay(Capsule().stroke(Theme.border, lineWidth: 1))
                    }
                    .buttonStyle(PressScale())
                } else {
                    Button {
                        showWarmup = true
                    } label: {
                        Label("Warmup · ~10 min", systemImage: "flame")
                            .font(.body(14, weight: .bold))
                            .frame(maxWidth: .infinity, minHeight: 50)
                            .background(Theme.surface)
                            .foregroundStyle(Theme.orange)
                            .clipShape(RoundedRectangle(cornerRadius: 18))
                            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.orange.opacity(0.3), lineWidth: 1))
                    }
                    .buttonStyle(PressScale())
                    .padding(.horizontal, 24)

                    Button {
                        let s = WorkoutSession(day: day)
                        context.insert(s)
                        active = s
                        startedAt = .now
                        exIndex = 0
                        UIApplication.shared.isIdleTimerDisabled = true
                        if let first = exercises.first {
                            LiveActivityManager.shared.start(
                                day: day, exerciseName: first.name,
                                totalSets: Program.progression(for: first, week: week).sets,
                                startedAt: startedAt, totalExercises: exercises.count)
                        }
                    } label: {
                        Text("Start Session")
                            .font(.body(17, weight: .bold))
                            .frame(maxWidth: .infinity, minHeight: 60)
                            .background(Theme.lime).foregroundStyle(Theme.bg)
                            .clipShape(RoundedRectangle(cornerRadius: 20))
                    }
                    .buttonStyle(PressScale())
                    .padding(.horizontal, 24)
                }
            }

            Spacer()

            // Improvise: swap today's session
            VStack(spacing: 10) {
                Text(day == "rest" ? "TRAIN ANYWAY" : "SWAP THE DAY")
                    .font(.body(10, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                HStack(spacing: 10) {
                    ForEach(["push", "pull", "legs", "cardio"], id: \.self) { d in
                        let selected = d == day
                        Button {
                            withAnimation(.spring(duration: 0.35)) {
                                dayOverride = d == scheduledDay ? nil : d
                            }
                            UISelectionFeedbackGenerator().selectionChanged()
                        } label: {
                            VStack(spacing: 4) {
                                Image(systemName: dayIcon(d))
                                    .font(.system(size: 16, weight: .bold))
                                Text(d.capitalized).font(.body(10, weight: .semibold))
                                if d == scheduledDay {
                                    Circle().fill(selected ? Theme.bg : Theme.lime).frame(width: 4, height: 4)
                                }
                            }
                            .frame(maxWidth: .infinity, minHeight: 62)
                            .background(selected ? Theme.lime : Theme.surface)
                            .foregroundStyle(selected ? Theme.bg : Theme.muted)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(selected ? .clear : Theme.border, lineWidth: 1))
                        }
                        .buttonStyle(PressScale())
                    }
                }
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 16)
        }
    }

    // MARK: - Focus mode (one exercise at a time, big targets)

    private func focusView(_ session: WorkoutSession) -> some View {
        let ex = exercises[exIndex]
        let prog = Program.progression(for: ex, week: week)
        let setsDone = session.sets.filter { $0.exerciseId == ex.id }.count

        return ScrollView {
            VStack(spacing: 18) {
                // Progress strip
                HStack(spacing: 6) {
                    ForEach(exercises.indices, id: \.self) { i in
                        Capsule()
                            .fill(i == exIndex ? Theme.lime : i < exIndex ? Theme.green : Theme.surface2)
                            .frame(height: 4)
                    }
                }

                // Exercise header with prev/next
                HStack {
                    Button { if exIndex > 0 { exIndex -= 1 } } label: {
                        Image(systemName: "chevron.left").foregroundStyle(exIndex > 0 ? Theme.text : Theme.surface2)
                    }
                    Spacer()
                    VStack(spacing: 4) {
                        Text(ex.name).font(.heading(22)).foregroundStyle(Theme.text).multilineTextAlignment(.center)
                        if let grip = ex.gripNote {
                            Text(grip).font(.body(11, weight: .bold)).foregroundStyle(Theme.orange)
                        }
                    }
                    Spacer()
                    Button { if exIndex < exercises.count - 1 { exIndex += 1 } } label: {
                        Image(systemName: "chevron.right").foregroundStyle(exIndex < exercises.count - 1 ? Theme.text : Theme.surface2)
                    }
                }

                // Set counter
                Text("SET \(min(setsDone + 1, prog.sets)) OF \(prog.sets) · TARGET \(prog.reps)\(prog.tempo.map { " · \($0)" } ?? "")")
                    .font(.body(12, weight: .bold)).tracking(1.5)
                    .foregroundStyle(setsDone >= prog.sets ? Theme.green : Theme.lime)

                // Music mini-player
                MusicMiniPlayer()

                // One-tap form cues
                DisclosureGroup {
                    VStack(alignment: .leading, spacing: 8) {
                        ExerciseMotionView(exerciseId: ex.id)
                            .frame(maxHeight: 180)
                            .frame(maxWidth: .infinity)
                        ForEach(ex.cues, id: \.self) { Text("• \($0)").font(.body(15)).foregroundStyle(Theme.text) }
                        ForEach(ex.commonMistakes, id: \.self) { Text("✕ \($0)").font(.body(14)).foregroundStyle(Theme.orange) }
                        if let note = ex.ramanNote {
                            Text(note).font(.body(13)).italic().foregroundStyle(Theme.muted).padding(.top, 4)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.top, 8)
                } label: {
                    Label("Form & mistakes", systemImage: "book.fill")
                        .font(.body(14, weight: .semibold)).foregroundStyle(Theme.blue)
                }
                .card()

                // Steppers — with weight delta hint from last session
                VStack(spacing: 4) {
                    stepper(label: "KG", value: $weight, step: 2.5, display: weight.formatted())
                    if let last = lastUsedWeight {
                        let delta = weight - last
                        let sign = delta > 0 ? "↑" : delta < 0 ? "↓" : "="
                        let label = delta == 0
                            ? "= \(last.formatted()) kg last session"
                            : "\(sign) \(abs(delta).formatted()) kg from last session (\(last.formatted()) kg)"
                        Text(label)
                            .font(.body(11, weight: .semibold))
                            .foregroundStyle(delta > 0 ? Theme.green : delta < 0 ? Theme.orange : Theme.muted)
                            .frame(maxWidth: .infinity, alignment: .center)
                    }
                }
                stepperInt(label: "REPS", value: $reps)

                // Pain
                VStack(alignment: .leading, spacing: 8) {
                    Text("PAIN \(pain)/10").font(.body(12, weight: .bold)).tracking(1.5)
                        .foregroundStyle(pain > 3 ? Theme.red : pain > 0 ? Theme.orange : Theme.muted)
                    Slider(value: Binding(
                        get: { Double(pain) },
                        set: { newValue in
                            let v = Int(newValue)
                            let crossed = v > 3 && pain <= 3
                            pain = v
                            if crossed {
                                UINotificationFeedbackGenerator().notificationOccurred(.error)
                                showPainProtocol = true
                            }
                        }), in: 0...10, step: 1)
                        .tint(pain > 3 ? Theme.red : Theme.lime)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .card()

                // Rest timer — context-aware message
                if let ends = restEndsAt {
                    let nextName = isExerciseTransitionRest && exIndex + 1 < exercises.count
                        ? exercises[exIndex + 1].name : nil
                    RestTimerCard(endsAt: ends, total: restTotal,
                                  nextExerciseName: nextName,
                                  isLastSetOfSession: false) {
                        withAnimation(.spring(duration: 0.35)) { restEndsAt = nil }
                    }
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                }

                // Log set — button text reflects the moment
                let isLastSet = setsDone + 1 >= prog.sets
                let isLastEx  = isLastSet && exIndex >= exercises.count - 1
                Button {
                    let set = LoggedSet(exerciseId: ex.id, weight: weight, reps: reps, pain: pain)
                    session.sets.append(set)
                    session.totalVolumeKg += weight * Double(reps)
                    pain = 0
                    let finishedExercise = setsDone + 1 >= prog.sets
                    let isLastExercise = finishedExercise && exIndex >= exercises.count - 1

                    // 60s between sets of same exercise; phase-scaled between exercises.
                    let interExerciseRest: TimeInterval = [1: 90.0, 2: 120.0, 3: 150.0, 4: 180.0][Program.phase(forWeek: week)] ?? 90
                    restTotal = finishedExercise ? interExerciseRest : 60
                    isExerciseTransitionRest = finishedExercise && !isLastExercise
                    withAnimation(.spring(duration: 0.4)) {
                        restEndsAt = isLastExercise ? nil : Date.now.addingTimeInterval(restTotal)
                        justLogged = true
                    }
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) {
                        withAnimation { justLogged = false }
                    }
                    if finishedExercise, exIndex < exercises.count - 1 {
                        UINotificationFeedbackGenerator().notificationOccurred(.success)
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
                            withAnimation(.spring(duration: 0.45)) { exIndex += 1 }
                        }
                    } else {
                        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                    }

                    // Mirror state onto lock screen / Dynamic Island
                    let nextEx = finishedExercise && exIndex < exercises.count - 1 ? exercises[exIndex + 1] : ex
                    let nextProg = Program.progression(for: nextEx, week: week)
                    let nextSetsDone = nextEx.id == ex.id ? setsDone + 1 : session.sets.filter { $0.exerciseId == nextEx.id }.count
                    // nextExerciseName = exercise after the next (shown as preview during inter-exercise rest)
                    let afterNext = finishedExercise && (exIndex + 2) < exercises.count ? exercises[exIndex + 2].name : nil
                    LiveActivityManager.shared.update(
                        exerciseName: nextEx.name,
                        setNumber: min(nextSetsDone + 1, nextProg.sets),
                        totalSets: nextProg.sets,
                        setsLogged: session.sets.count,
                        restEndsAt: restEndsAt,
                        startedAt: startedAt,
                        volumeKg: session.totalVolumeKg,
                        nextExerciseName: finishedExercise ? afterNext : nil,
                        totalExercises: exercises.count,
                        exerciseIndex: finishedExercise ? min(exIndex + 1, exercises.count - 1) : exIndex,
                        isExerciseTransition: finishedExercise && !isLastExercise)
                } label: {
                    let label: String = {
                        if justLogged { return "Logged" }
                        if isLastEx   { return "Finish Strong" }
                        if isLastSet  { return "Last Set →" }
                        return "Log Set \(min(setsDone + 1, prog.sets))"
                    }()
                    HStack(spacing: 10) {
                        if justLogged {
                            Image(systemName: "checkmark")
                                .font(.system(size: 20, weight: .heavy))
                                .transition(.scale.combined(with: .opacity))
                        }
                        Text(label)
                            .font(.body(18, weight: .bold))
                            .contentTransition(.numericText())
                    }
                    .frame(maxWidth: .infinity, minHeight: 64)
                    .background(justLogged ? Theme.green : isLastEx ? Theme.orange : Theme.lime)
                    .foregroundStyle(Theme.bg)
                    .clipShape(RoundedRectangle(cornerRadius: 20))
                }
                .buttonStyle(PressScale())
                .sensoryFeedback(.impact(weight: .medium), trigger: justLogged)

                Button("End Session") { finish(session) }
                    .font(.body(14, weight: .semibold)).foregroundStyle(Theme.muted)
                    .padding(.bottom, 16)
            }
            .padding(16)
        }
    }

    private func stepper(label: String, value: Binding<Double>, step: Double, display: String) -> some View {
        HStack {
            Text(label).font(.body(12, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
            Spacer()
            Button {
                withAnimation(.snappy(duration: 0.2)) { value.wrappedValue = max(0, value.wrappedValue - step) }
                UISelectionFeedbackGenerator().selectionChanged()
            } label: { stepBtn("minus") }
            Text(display)
                .font(.heading(34)).foregroundStyle(Theme.text).frame(minWidth: 90)
                .contentTransition(.numericText(value: value.wrappedValue))
            Button {
                withAnimation(.snappy(duration: 0.2)) { value.wrappedValue += step }
                UISelectionFeedbackGenerator().selectionChanged()
            } label: { stepBtn("plus") }
        }
        .card()
    }

    private func stepperInt(label: String, value: Binding<Int>) -> some View {
        HStack {
            Text(label).font(.body(12, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
            Spacer()
            Button {
                withAnimation(.snappy(duration: 0.2)) { value.wrappedValue = max(0, value.wrappedValue - 1) }
                UISelectionFeedbackGenerator().selectionChanged()
            } label: { stepBtn("minus") }
            Text("\(value.wrappedValue)")
                .font(.heading(34)).foregroundStyle(Theme.text).frame(minWidth: 90)
                .contentTransition(.numericText(value: Double(value.wrappedValue)))
            Button {
                withAnimation(.snappy(duration: 0.2)) { value.wrappedValue += 1 }
                UISelectionFeedbackGenerator().selectionChanged()
            } label: { stepBtn("plus") }
        }
        .card()
    }

    private func stepBtn(_ icon: String) -> some View {
        Image(systemName: icon)
            .font(.system(size: 20, weight: .bold))
            .frame(width: 56, height: 56)
            .background(Theme.surface2)
            .foregroundStyle(Theme.text)
            .clipShape(Circle())
    }

    // MARK: - Finish

    @State private var prs: [String] = []

    private func finish(_ session: WorkoutSession) {
        session.durationMinutes = max(1, Int(Date.now.timeIntervalSince(startedAt) / 60))
        UIApplication.shared.isIdleTimerDisabled = false
        LiveActivityManager.shared.end()
        prs = detectPRs(session)
        showFinished = true
        if !prs.isEmpty { UINotificationFeedbackGenerator().notificationOccurred(.success) }
        Task {
            await HealthKitManager.shared.saveWorkout(
                day: session.day, start: startedAt, end: .now, volumeKg: session.totalVolumeKg)
            session.healthKitSynced = true
        }
    }

    // Epley e1RM: did any exercise today beat its all-time best from previous sessions?
    private func detectPRs(_ session: WorkoutSession) -> [String] {
        func e1RM(_ s: LoggedSet) -> Double { s.weight * (1 + Double(s.reps) / 30) }
        var bests: [String: Double] = [:]
        for old in sessions where old.id != session.id {
            for s in old.sets { bests[s.exerciseId] = max(bests[s.exerciseId] ?? 0, e1RM(s)) }
        }
        var beaten: Set<String> = []
        for s in session.sets where s.weight > 0 {
            if e1RM(s) > (bests[s.exerciseId] ?? 0), bests[s.exerciseId] != nil {
                beaten.insert(s.exerciseId)
            }
        }
        return beaten.compactMap { id in Program.allExercises.first { $0.id == id }?.name }
    }

    private func summaryView(_ session: WorkoutSession) -> some View {
        SessionFinaleView(session: session, prs: prs) {
            BackupManager.backup(sessions)   // the story survives reinstalls
            active = nil
            showFinished = false
            prs = []
            dayOverride = nil   // back to schedule after an improvised session
        }
    }
}

// MARK: - Rest timer

struct RestTimerCard: View {
    let endsAt: Date
    let total: TimeInterval
    var nextExerciseName: String?     // non-nil = inter-exercise rest
    var isLastSetOfSession: Bool
    var onDone: () -> Void

    var body: some View {
        TimelineView(.periodic(from: .now, by: 0.25)) { ctx in
            let remaining = max(0, endsAt.timeIntervalSince(ctx.date))
            let progress = total > 0 ? remaining / total : 0
            let tenSecWarning = remaining > 0 && remaining <= 10

            HStack(spacing: 16) {
                ZStack {
                    Circle().stroke(Theme.surface2, lineWidth: 5)
                    Circle()
                        .trim(from: 0, to: progress)
                        .stroke(tenSecWarning ? Theme.orange : Theme.lime,
                                style: StrokeStyle(lineWidth: 5, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                        .animation(.linear(duration: 0.25), value: progress)
                    Text(remaining > 0 ? timeString(remaining) : "Go")
                        .font(.system(size: remaining > 0 ? 17 : 15, weight: .heavy, design: .rounded))
                        .monospacedDigit()
                        .foregroundStyle(remaining > 0 ? Theme.text : Theme.lime)
                        .contentTransition(.numericText(countsDown: true))
                }
                .frame(width: 64, height: 64)

                VStack(alignment: .leading, spacing: 3) {
                    Text("REST").font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                    if remaining > 0 {
                        if let next = nextExerciseName {
                            Text("Next up: \(next)")
                                .font(.body(15, weight: .semibold)).foregroundStyle(Theme.text)
                                .lineLimit(1).minimumScaleFactor(0.8)
                        } else {
                            Text("Breathe. Same exercise.")
                                .font(.body(15, weight: .semibold)).foregroundStyle(Theme.text)
                        }
                    } else {
                        Text(nextExerciseName != nil ? "Move to \(nextExerciseName!)." : "Go. Next set.")
                            .font(.body(15, weight: .semibold)).foregroundStyle(Theme.lime)
                            .lineLimit(1).minimumScaleFactor(0.8)
                    }
                }
                Spacer()
                Button("Skip") { onDone() }
                    .font(.body(13, weight: .semibold)).foregroundStyle(Theme.muted)
            }
            .card()
            .onChange(of: tenSecWarning) { _, active in
                if active { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
            }
            .onChange(of: remaining <= 0) { _, done in
                if done {
                    UINotificationFeedbackGenerator().notificationOccurred(.warning)
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { onDone() }
                }
            }
        }
    }

    private func timeString(_ t: TimeInterval) -> String {
        String(format: "%d:%02d", Int(t) / 60, Int(t) % 60)
    }
}

// MARK: - Button press scale

struct PressScale: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
            .animation(.snappy(duration: 0.15), value: configuration.isPressed)
    }
}

// MARK: - Session finale: the payoff screen

struct SessionFinaleView: View {
    let session: WorkoutSession
    let prs: [String]
    var onDone: () -> Void

    @State private var sealScale: CGFloat = 0.3
    @State private var shownVolume: Double = 0
    @State private var rowsIn = false
    @State private var journalText = ""
    @State private var mood = ""
    @State private var showCooldown = false

    private func moodChip(_ icon: String, tag: String, color: Color) -> some View {
        Button {
            withAnimation(.spring(duration: 0.3)) { mood = mood == tag ? "" : tag }
            UISelectionFeedbackGenerator().selectionChanged()
        } label: {
            Image(systemName: icon)
                .font(.system(size: 20, weight: .bold))
                .foregroundStyle(mood == tag ? Theme.bg : color)
                .frame(width: 52, height: 52)
                .background(mood == tag ? color : Theme.surface)
                .clipShape(Circle())
                .overlay(Circle().stroke(mood == tag ? .clear : Theme.border, lineWidth: 1))
                .scaleEffect(mood == tag ? 1.08 : 1)
        }
        .buttonStyle(PressScale())
    }

    var body: some View {
        VStack(spacing: 0) {
            Spacer()

            // Seal drops in with a bounce
            Image(systemName: prs.isEmpty ? "checkmark.seal.fill" : "trophy.fill")
                .font(.system(size: 64))
                .foregroundStyle(prs.isEmpty ? Theme.lime : Theme.orange)
                .shadow(color: (prs.isEmpty ? Theme.lime : Theme.orange).opacity(0.6), radius: 18)
                .scaleEffect(sealScale)

            Text(prs.isEmpty ? "Banked." : "Record day.")
                .font(.heading(34)).foregroundStyle(Theme.text)
                .padding(.top, 18)

            // Volume counts up
            Text("\(Int(shownVolume))")
                .font(.system(size: 56, weight: .heavy, design: .rounded))
                .monospacedDigit()
                .foregroundStyle(Theme.lime)
                .contentTransition(.numericText(value: shownVolume))
                .padding(.top, 6)
            Text("KG MOVED")
                .font(.body(11, weight: .bold)).tracking(2.5).foregroundStyle(Theme.muted)

            // Stat pills
            HStack(spacing: 12) {
                statPill(icon: "square.stack.3d.up.fill", value: "\(session.sets.count)", label: "SETS")
                statPill(icon: "clock.fill", value: "\(session.durationMinutes)m", label: "TIME")
                statPill(icon: "heart.fill", value: "✓", label: "HEALTH")
            }
            .padding(.top, 22)
            .opacity(rowsIn ? 1 : 0)
            .offset(y: rowsIn ? 0 : 14)

            // PR banner
            if !prs.isEmpty {
                VStack(spacing: 4) {
                    ForEach(prs, id: \.self) { name in
                        Label("\(name) — new e1RM best", systemImage: "arrow.up.right")
                            .font(.body(13, weight: .bold)).foregroundStyle(Theme.orange)
                    }
                }
                .padding(.top, 18)
                .opacity(rowsIn ? 1 : 0)
            }

            // Coach line — specific to day + week + mood
            if rowsIn {
                Text(CoachVoice.finale(day: session.day, week: Program.currentWeek(), mood: mood, volume: session.totalVolumeKg))
                    .font(.body(13)).italic()
                    .foregroundStyle(Theme.muted)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 32)
                    .padding(.top, 16)
                    .transition(.opacity)
            }

            // Journal: how did it feel?
            VStack(spacing: 12) {
                HStack(spacing: 14) {
                    moodChip("flame.fill",        tag: "fire",  color: Theme.orange)
                    moodChip("hand.thumbsup.fill", tag: "good",  color: Theme.green)
                    moodChip("minus.circle.fill",  tag: "meh",   color: Theme.muted)
                    moodChip("cloud.rain.fill",    tag: "rough", color: Theme.blue)
                }
                TextField("One line for the journal…", text: $journalText)
                    .font(.body(14))
                    .padding(.horizontal, 16).padding(.vertical, 12)
                    .background(Theme.surface)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                    .overlay(RoundedRectangle(cornerRadius: 14).stroke(Theme.border, lineWidth: 1))
                    .padding(.horizontal, 24)
            }
            .padding(.top, 12)
            .opacity(rowsIn ? 1 : 0)

            Spacer()

            HStack(spacing: 12) {
                Button {
                    showCooldown = true
                } label: {
                    Label("Cooldown", systemImage: "wind")
                        .font(.body(14, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 56)
                        .background(Theme.surface).foregroundStyle(Theme.blue)
                        .clipShape(RoundedRectangle(cornerRadius: 18))
                        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.blue.opacity(0.3), lineWidth: 1))
                }
                .buttonStyle(PressScale())

                Button {
                    session.mood = mood
                    session.journal = journalText.trimmingCharacters(in: .whitespaces)
                    onDone()
                } label: {
                    Text("Done")
                        .font(.body(16, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 56)
                        .background(Theme.surface2).foregroundStyle(Theme.text)
                        .clipShape(RoundedRectangle(cornerRadius: 18))
                }
                .buttonStyle(PressScale())
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 28)
        }
        .onAppear {
            withAnimation(.spring(duration: 0.55, bounce: 0.5)) { sealScale = 1 }
            withAnimation(.easeOut(duration: 1.1).delay(0.25)) { shownVolume = session.totalVolumeKg }
            withAnimation(.spring(duration: 0.5).delay(0.7)) { rowsIn = true }
        }
        .fullScreenCover(isPresented: $showCooldown) {
            WarmupView(day: session.day, phase: "post") { showCooldown = false }
        }
    }

    private func statPill(icon: String, value: String, label: String) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon).font(.system(size: 14, weight: .bold)).foregroundStyle(Theme.lime)
            Text(value).font(.system(size: 17, weight: .heavy, design: .rounded)).foregroundStyle(Theme.text)
            Text(label).font(.body(9, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
        }
        .frame(width: 86)
        .padding(.vertical, 14)
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.border, lineWidth: 1))
    }
}

// MARK: - Pain protocol: non-dismissible until acknowledged

struct PainProtocolModal: View {
    var onRest: () -> Void
    var onAcknowledge: () -> Void
    @State private var appeared = false

    var body: some View {
        ZStack {
            // No tap-through, no tap-to-dismiss. The protocol must be acknowledged.
            Theme.bg.opacity(0.92).ignoresSafeArea()

            VStack(spacing: 0) {
                Image(systemName: "hand.raised.fill")
                    .font(.system(size: 40, weight: .bold))
                    .foregroundStyle(Theme.red)
                    .shadow(color: Theme.red.opacity(0.5), radius: 14)
                    .padding(.bottom, 14)

                Text("Stop the set.")
                    .font(.heading(28)).foregroundStyle(Theme.text)
                Text("Pain above 3/10 is a signal, not a challenge.")
                    .font(.body(14)).foregroundStyle(Theme.muted)
                    .padding(.top, 4)

                VStack(alignment: .leading, spacing: 14) {
                    protocolRow(num: "1", text: "Rest 2 minutes. Fully.")
                    protocolRow(num: "2", text: "Try once more at reduced load.")
                    protocolRow(num: "3", text: "Still above 3/10? Skip the exercise. Log it. Move on.")
                }
                .padding(20)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Theme.surface)
                .clipShape(RoundedRectangle(cornerRadius: 20))
                .overlay(RoundedRectangle(cornerRadius: 20).stroke(Theme.red.opacity(0.3), lineWidth: 1))
                .padding(.vertical, 24)

                Button(action: onRest) {
                    Label("Start 2-min rest", systemImage: "timer")
                        .font(.body(16, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 56)
                        .background(Theme.red).foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 18))
                }
                .buttonStyle(PressScale())

                Button(action: onAcknowledge) {
                    Text("I understand")
                        .font(.body(14, weight: .semibold)).foregroundStyle(Theme.muted)
                        .padding(.top, 14)
                }
            }
            .padding(28)
            .scaleEffect(appeared ? 1 : 0.92)
            .opacity(appeared ? 1 : 0)
        }
        .onAppear {
            withAnimation(.spring(duration: 0.4, bounce: 0.3)) { appeared = true }
        }
    }

    private func protocolRow(num: String, text: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Text(num)
                .font(.system(size: 13, weight: .heavy, design: .rounded))
                .foregroundStyle(Theme.bg)
                .frame(width: 24, height: 24)
                .background(Theme.red).clipShape(Circle())
            Text(text)
                .font(.body(15, weight: .semibold)).foregroundStyle(Theme.text)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}
