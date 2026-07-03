import SwiftUI

// Morning rehab checklist (resets daily) + supplement stack with "take now" highlighting.
struct RehabView: View {
    @State private var checked: Set<String> = []
    @State private var celebrate = false

    private var todayKey: String {
        "rehab-" + Calendar.current.startOfDay(for: .now).formatted(.iso8601.year().month().day())
    }
    private var allDone: Bool { checked.count == Program.bundle.morningRehab.count }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    // Rehab checklist
                    VStack(alignment: .leading, spacing: 4) {
                        Text("EVERY MORNING").font(.body(12, weight: .bold)).tracking(2).foregroundStyle(Theme.lime)
                        Text(allDone ? "Rehab done.\nWrist and leg thank you." : "Five movements.\nFour minutes.")
                            .font(.heading(28)).foregroundStyle(Theme.text)
                            .contentTransition(.opacity)
                    }
                    .padding(.top, 8)

                    ForEach(Program.bundle.morningRehab) { item in
                        let isOn = checked.contains(item.id)
                        Button {
                            withAnimation(.spring(duration: 0.35)) {
                                if isOn { checked.remove(item.id) } else { checked.insert(item.id) }
                            }
                            save()
                            if isOn {
                                UISelectionFeedbackGenerator().selectionChanged()
                            } else {
                                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                                if checked.count == Program.bundle.morningRehab.count {
                                    UINotificationFeedbackGenerator().notificationOccurred(.success)
                                    withAnimation(.spring(duration: 0.5)) { celebrate = true }
                                }
                            }
                        } label: {
                            HStack(spacing: 14) {
                                ZStack {
                                    Circle()
                                        .strokeBorder(isOn ? Theme.lime : Theme.border, lineWidth: 2)
                                        .background(Circle().fill(isOn ? Theme.lime : .clear))
                                        .frame(width: 28, height: 28)
                                    if isOn {
                                        Image(systemName: "checkmark")
                                            .font(.system(size: 13, weight: .heavy))
                                            .foregroundStyle(Theme.bg)
                                            .transition(.scale.combined(with: .opacity))
                                    }
                                }
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(item.name)
                                        .font(.body(15, weight: .bold))
                                        .foregroundStyle(isOn ? Theme.muted : Theme.text)
                                        .strikethrough(isOn, color: Theme.muted)
                                    Text("\(item.sets) × \(item.reps)")
                                        .font(.body(12, weight: .semibold)).foregroundStyle(Theme.lime.opacity(isOn ? 0.5 : 1))
                                    Text(item.notes).font(.body(12)).foregroundStyle(Theme.muted)
                                }
                                Spacer()
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .card()
                            .opacity(isOn ? 0.72 : 1)
                        }
                        .buttonStyle(PressScale())
                    }

                    // Supplements
                    VStack(alignment: .leading, spacing: 4) {
                        Text("THE STACK").font(.body(12, weight: .bold)).tracking(2).foregroundStyle(Theme.blue)
                        Text("Supplements").font(.heading(24)).foregroundStyle(Theme.text)
                    }
                    .padding(.top, 12)

                    ForEach(Program.bundle.supplements, id: \.name) { sup in
                        let now = isRelevantNow(sup)
                        VStack(alignment: .leading, spacing: 6) {
                            HStack {
                                Text(sup.name).font(.body(15, weight: .bold)).foregroundStyle(Theme.text)
                                Spacer()
                                if now {
                                    Text("NOW")
                                        .font(.body(10, weight: .heavy)).tracking(1)
                                        .padding(.horizontal, 8).padding(.vertical, 3)
                                        .background(Theme.lime).foregroundStyle(Theme.bg)
                                        .clipShape(Capsule())
                                } else {
                                    Text(sup.priority)
                                        .font(.body(10, weight: .bold)).tracking(1)
                                        .foregroundStyle(sup.priority == "HIGH" ? Theme.orange : Theme.muted)
                                }
                            }
                            Text("\(sup.dose) · \(sup.timing)").font(.body(13, weight: .semibold)).foregroundStyle(Theme.lime)
                            Text(sup.purpose).font(.body(13)).foregroundStyle(Theme.muted)
                            if let note = sup.note {
                                Text(note).font(.body(12)).italic().foregroundStyle(Theme.muted)
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .card()
                        .overlay(
                            RoundedRectangle(cornerRadius: 20)
                                .stroke(now ? Theme.lime.opacity(0.5) : .clear, lineWidth: 1.5)
                        )
                    }
                }
                .padding(16)
            }
            .background(Theme.bg)
            .navigationTitle("Rehab")
            .toolbarTitleDisplayMode(.inline)
            .overlay {
                if celebrate {
                    CelebrationView { celebrate = false }
                }
            }
        }
        .onAppear(perform: load)
    }

    // Highlight the supplement whose window is now: collagen 30–60 min pre-training (morning
    // training assumed 9–11), magnesium in the evening, D3/omega with meals.
    private func isRelevantNow(_ sup: Supplement) -> Bool {
        let hour = Calendar.current.component(.hour, from: .now)
        let name = sup.name.lowercased()
        if name.contains("collagen") { return (8...11).contains(hour) && Program.day() != "rest" }
        if name.contains("magnesium") { return hour >= 21 }
        if name.contains("creatine") { return (7...10).contains(hour) }
        return false
    }

    private func save() {
        AppState.defaults.set(Array(checked), forKey: todayKey)
    }
    private func load() {
        checked = Set(AppState.defaults.stringArray(forKey: todayKey) ?? [])
    }
}

// Brief full-screen lime pulse + checkmark when all five are done.
struct CelebrationView: View {
    var onDone: () -> Void
    @State private var scale: CGFloat = 0.4
    @State private var opacity: Double = 0

    var body: some View {
        ZStack {
            Theme.bg.opacity(0.82).ignoresSafeArea()
            VStack(spacing: 12) {
                Image(systemName: "checkmark.seal.fill")
                    .font(.system(size: 72)).foregroundStyle(Theme.lime)
                    .scaleEffect(scale)
                Text("Rehab done for today")
                    .font(.heading(22)).foregroundStyle(Theme.text)
            }
            .opacity(opacity)
        }
        .onTapGesture { onDone() }
        .onAppear {
            withAnimation(.spring(duration: 0.5, bounce: 0.45)) { scale = 1; opacity = 1 }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.8) {
                withAnimation(.easeOut(duration: 0.3)) { opacity = 0 }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.3, execute: onDone)
            }
        }
    }
}
