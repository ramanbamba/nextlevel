import SwiftUI

// Warmup / Cooldown — plan-card design.
// Show the full plan upfront. One 10-min countdown at the top.
// User checks off each item at their own pace. No forced step advancement.
struct WarmupView: View {
    let day: String
    let phase: String       // "pre" | "post"
    var onClose: () -> Void

    struct PlanStep: Identifiable {
        let id = UUID()
        let title: String
        let detail: String
        let duration: String    // "5 min", "60s", etc. — display only
        let icon: String
        let exerciseId: String? // for ExerciseMotionView gif; nil = no image
    }

    @State private var steps: [PlanStep] = []
    @State private var checked: Set<UUID> = []
    @State private var timerStart: Date = .now
    @State private var finished = false

    private let totalSeconds: TimeInterval = 600   // 10 min

    var body: some View {
        ZStack {
            Theme.bg.ignoresSafeArea()
            if finished {
                doneView
            } else {
                planView
            }
        }
        .onAppear { build(); timerStart = .now }
    }

    // MARK: - Build the step list

    private func build() {
        var list: [PlanStep] = []

        if phase == "pre" {
            list.append(PlanStep(
                title: "Easy Cardio",
                detail: "Cross trainer or treadmill. Easy pace, short strides. You're raising core temperature — not training yet.",
                duration: "5 min",
                icon: "figure.walk.motion",
                exerciseId: nil))
        }

        let stretches = Program.stretches(for: day, phase: phase)
        for s in stretches {
            list.append(PlanStep(
                title: s.name,
                detail: [s.setup, s.execution].filter { !$0.isEmpty }.joined(separator: " "),
                duration: s.duration,
                icon: phase == "pre" ? "figure.flexibility" : "figure.cooldown",
                exerciseId: s.id))
        }

        // If no stretches in data yet, give a sensible fallback
        if list.isEmpty && phase == "post" {
            list.append(PlanStep(
                title: "Static Stretch",
                detail: "Hold each tight area for 30–60 seconds. Focus on what you just worked.",
                duration: "10 min", icon: "figure.cooldown", exerciseId: nil))
        }

        steps = list
    }

    // MARK: - Plan view

    private var planView: some View {
        VStack(spacing: 0) {
            // ── Header ────────────────────────────────────────────────
            HStack {
                Text(phase == "pre" ? "WARMUP" : "COOLDOWN")
                    .font(.body(11, weight: .bold)).tracking(2.5).foregroundStyle(Theme.lime)
                Spacer()
                Button { onClose() } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 13, weight: .bold)).foregroundStyle(Theme.muted)
                        .frame(width: 34, height: 34).background(Theme.surface).clipShape(Circle())
                }
            }
            .padding(.horizontal, 20).padding(.top, 20).padding(.bottom, 16)

            // ── Timer ─────────────────────────────────────────────────
            TimelineView(.periodic(from: .now, by: 1)) { ctx in
                let elapsed = ctx.date.timeIntervalSince(timerStart)
                let remaining = max(0, totalSeconds - elapsed)
                let pct = min(elapsed / totalSeconds, 1.0)
                let overtime = elapsed > totalSeconds

                VStack(spacing: 6) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 6)
                            .fill(Theme.surface2)
                            .frame(height: 4)
                        GeometryReader { geo in
                            RoundedRectangle(cornerRadius: 6)
                                .fill(overtime ? Theme.orange : Theme.lime)
                                .frame(width: geo.size.width * pct)
                                .animation(.linear(duration: 1), value: pct)
                        }
                    }
                    .frame(height: 4)

                    HStack {
                        Text(overtime ? "OVERTIME" : "10 MIN GOAL")
                            .font(.body(9, weight: .bold)).tracking(1.5)
                            .foregroundStyle(overtime ? Theme.orange : Theme.muted)
                        Spacer()
                        Text(timeString(overtime ? elapsed : remaining))
                            .font(.system(size: 22, weight: .heavy, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(overtime ? Theme.orange : Theme.text)
                    }
                }
                .padding(.horizontal, 20)
            }

            // ── Steps ─────────────────────────────────────────────────
            ScrollView {
                VStack(spacing: 12) {
                    ForEach(Array(steps.enumerated()), id: \.element.id) { i, step in
                        let done = checked.contains(step.id)
                        Button {
                            withAnimation(.spring(duration: 0.3)) {
                                if done { checked.remove(step.id) } else { checked.insert(step.id) }
                            }
                            UIImpactFeedbackGenerator(style: .light).impactOccurred()
                        } label: {
                            stepRow(step: step, index: i, done: done)
                        }
                        .buttonStyle(PressScale())
                    }
                }
                .padding(.horizontal, 20).padding(.top, 16).padding(.bottom, 100)
            }

            // ── Done button ───────────────────────────────────────────
            VStack(spacing: 0) {
                LinearGradient(colors: [Theme.bg.opacity(0), Theme.bg],
                               startPoint: .top, endPoint: .bottom)
                    .frame(height: 32)
                Button {
                    UINotificationFeedbackGenerator().notificationOccurred(.success)
                    if phase == "pre" {
                        // Pre: close immediately — session start is one tap away on the screen below.
                        onClose()
                    } else {
                        withAnimation(.spring(duration: 0.5)) { finished = true }
                    }
                } label: {
                    Text(phase == "pre" ? "Done — Let's lift" : "Done")
                        .font(.body(16, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 56)
                        .background(Theme.lime).foregroundStyle(Theme.bg)
                        .clipShape(RoundedRectangle(cornerRadius: 20))
                }
                .buttonStyle(PressScale())
                .padding(.horizontal, 20).padding(.bottom, 28)
                .background(Theme.bg)
            }
        }
    }

    private func stepRow(step: PlanStep, index: Int, done: Bool) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top, spacing: 14) {
                // Checkbox
                ZStack {
                    Circle()
                        .strokeBorder(done ? Theme.lime : Theme.border,
                                      lineWidth: done ? 0 : 1.5)
                        .background(Circle().fill(done ? Theme.lime.opacity(0.2) : Theme.surface2))
                        .frame(width: 32, height: 32)
                    if done {
                        Image(systemName: "checkmark")
                            .font(.system(size: 13, weight: .heavy)).foregroundStyle(Theme.lime)
                            .transition(.scale.combined(with: .opacity))
                    } else {
                        Text("\(index + 1)")
                            .font(.system(size: 12, weight: .heavy, design: .rounded))
                            .foregroundStyle(Theme.muted)
                    }
                }

                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(step.title)
                            .font(.body(15, weight: .semibold))
                            .foregroundStyle(done ? Theme.muted : Theme.text)
                            .strikethrough(done, color: Theme.muted.opacity(0.5))
                        Spacer()
                        Text(step.duration)
                            .font(.system(size: 11, weight: .bold, design: .rounded))
                            .foregroundStyle(done ? Theme.muted.opacity(0.4) : Theme.lime)
                    }
                    if !done {
                        Text(step.detail)
                            .font(.body(12))
                            .foregroundStyle(Theme.muted)
                            .fixedSize(horizontal: false, vertical: true)
                            .lineLimit(3)
                    }
                }
            }
            .padding(14)

            // Gif / motion view if images exist for this step's id
            if !done, let exId = step.exerciseId {
                ExerciseMotionView(exerciseId: exId)
                    .frame(maxWidth: .infinity)
                    .frame(height: 140)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                    .padding(.horizontal, 14).padding(.bottom, 14)
            }
        }
        .background(done ? Theme.surface.opacity(0.5) : Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(
            done ? Theme.border.opacity(0.4) : Theme.border, lineWidth: 1))
        .opacity(done ? 0.65 : 1)
    }

    // MARK: - Done view

    private var doneView: some View {
        VStack(spacing: 16) {
            Spacer()
            Image(systemName: phase == "pre" ? "flame.fill" : "moon.stars.fill")
                .font(.system(size: 56))
                .foregroundStyle(phase == "pre" ? Theme.orange : Theme.blue)
                .shadow(color: (phase == "pre" ? Theme.orange : Theme.blue).opacity(0.5), radius: 16)
            Text(phase == "pre" ? "Primed." : "Recovered.")
                .font(.heading(30)).foregroundStyle(Theme.text)
            Text(phase == "pre" ? "Body's warm, joints are moving. Go lift." : "Good work. Eat, hydrate, sleep.")
                .font(.body(14)).foregroundStyle(Theme.muted)
            Button { onClose() } label: {
                Text(phase == "pre" ? "Start Session" : "Done")
                    .font(.body(16, weight: .bold))
                    .frame(maxWidth: .infinity, minHeight: 56)
                    .background(Theme.lime).foregroundStyle(Theme.bg)
                    .clipShape(RoundedRectangle(cornerRadius: 18))
            }
            .buttonStyle(PressScale()).padding(.horizontal, 24)
            Spacer()
        }
    }

    private func timeString(_ t: TimeInterval) -> String {
        let s = Int(t)
        return String(format: "%d:%02d", s / 60, s % 60)
    }
}

// MARK: - Form flipbook: two-frame public-domain demo (free-exercise-db, Unlicense)

struct ExerciseMotionView: View {
    let exerciseId: String
    @State private var frame = 0
    private let timer = Timer.publish(every: 1.0, on: .main, in: .common).autoconnect()

    var body: some View {
        if let path = Bundle.main.path(forResource: "\(exerciseId)-\(frame)", ofType: "jpg"),
           let img = UIImage(contentsOfFile: path) {
            Image(uiImage: img)
                .resizable()
                .aspectRatio(contentMode: .fit)
                .clipShape(RoundedRectangle(cornerRadius: 18))
                .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.border, lineWidth: 1))
                .onReceive(timer) { _ in
                    withAnimation(.easeInOut(duration: 0.25)) { frame = frame == 0 ? 1 : 0 }
                }
        }
    }
}
