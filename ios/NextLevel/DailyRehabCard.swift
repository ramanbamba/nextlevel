import SwiftUI

// Morning rehab section for the Today tab.
// Primary place to track daily rehab — opens expanded, auto-collapses on completion.
// Info button on each exercise opens a detail sheet with coaching notes.

private struct RehabDetailSheet: View {
    let item: RehabItem
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    // Flipbook (gym exercises only — shows nothing for rehab items gracefully)
                    ExerciseMotionView(exerciseId: item.id)
                        .frame(maxWidth: .infinity)
                        .frame(height: 180)

                    // Sets × reps
                    HStack(spacing: 16) {
                        statChip("\(item.sets)", "SETS")
                        statChip(item.reps, "REPS")
                    }

                    // Coaching note
                    VStack(alignment: .leading, spacing: 8) {
                        Text("HOW TO DO IT")
                            .font(.body(10, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                        Text(item.notes)
                            .font(.body(14)).foregroundStyle(Theme.text)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .card()
                }
                .padding(16)
            }
            .background(Theme.bg)
            .navigationTitle(item.name)
            .toolbarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Done") { dismiss() }
                        .font(.body(14, weight: .semibold)).foregroundStyle(Theme.lime)
                }
            }
        }
    }

    private func statChip(_ value: String, _ label: String) -> some View {
        VStack(spacing: 4) {
            Text(value)
                .font(.system(size: 22, weight: .heavy, design: .rounded)).foregroundStyle(Theme.text)
            Text(label)
                .font(.body(9, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
        }
        .frame(maxWidth: .infinity).padding(.vertical, 14)
        .background(Theme.surface).clipShape(RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(Theme.border, lineWidth: 1))
    }
}
struct DailyRehabCard: View {
    @State private var checked: Set<String> = []
    @State private var collapsed = false
    @State private var showCelebration = false
    @State private var detailItem: RehabItem?

    private var todayKey: String {
        "rehab-" + Calendar.current.startOfDay(for: .now)
            .formatted(.iso8601.year().month().day())
    }
    private var total: Int { Program.bundle.morningRehab.count }
    private var doneCount: Int { checked.count }
    private var allDone: Bool { doneCount == total }

    var body: some View {
        VStack(spacing: 0) {
            // ── Header ───────────────────────────────────────────────
            Button {
                withAnimation(.spring(duration: 0.4)) { collapsed.toggle() }
            } label: {
                HStack(spacing: 12) {
                    ZStack {
                        Circle()
                            .fill(allDone ? Theme.green.opacity(0.18) : Theme.surface2)
                            .frame(width: 36, height: 36)
                        Image(systemName: allDone ? "checkmark.circle.fill" : "figure.flexibility")
                            .font(.system(size: 17, weight: .bold))
                            .foregroundStyle(allDone ? Theme.green : Theme.lime)
                            .contentTransition(.symbolEffect(.replace))
                    }

                    VStack(alignment: .leading, spacing: 2) {
                        Text("Morning Rehab")
                            .font(.body(15, weight: .bold)).foregroundStyle(Theme.text)
                        Text(allDone ? "Done for today" : "\(doneCount) of \(total) complete")
                            .font(.body(11)).foregroundStyle(allDone ? Theme.green : Theme.muted)
                    }

                    Spacer()

                    // Progress pips
                    HStack(spacing: 4) {
                        ForEach(0..<total, id: \.self) { i in
                            Circle()
                                .fill(i < doneCount ? (allDone ? Theme.green : Theme.lime) : Theme.border)
                                .frame(width: 6, height: 6)
                                .animation(.spring(duration: 0.3), value: doneCount)
                        }
                    }

                    Image(systemName: collapsed ? "chevron.down" : "chevron.up")
                        .font(.system(size: 11, weight: .bold)).foregroundStyle(Theme.muted)
                        .padding(.leading, 6)
                }
                .padding(.horizontal, 16).padding(.vertical, 14)
            }
            .buttonStyle(PressScale())

            // ── Exercise list ─────────────────────────────────────────
            if !collapsed {
                Rectangle().fill(Theme.border.opacity(0.5)).frame(height: 1)

                ForEach(Array(Program.bundle.morningRehab.enumerated()), id: \.element.id) { i, item in
                    let isOn = checked.contains(item.id)

                    Button {
                        withAnimation(.spring(duration: 0.3)) {
                            if isOn { checked.remove(item.id) } else { checked.insert(item.id) }
                        }
                        UIImpactFeedbackGenerator(style: .light).impactOccurred()
                        save()
                        if !isOn && checked.count == total {
                            UINotificationFeedbackGenerator().notificationOccurred(.success)
                            withAnimation(.spring(duration: 0.5)) { showCelebration = true }
                            // Auto-collapse after celebration
                            DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                                withAnimation(.spring(duration: 0.5)) { collapsed = true }
                            }
                        }
                    } label: {
                        HStack(spacing: 14) {
                            // Checkbox
                            ZStack {
                                Circle()
                                    .strokeBorder(
                                        isOn ? Theme.lime : Theme.border,
                                        lineWidth: isOn ? 0 : 1.5
                                    )
                                    .background(
                                        Circle().fill(isOn ? Theme.lime.opacity(0.2) : .clear)
                                    )
                                    .frame(width: 30, height: 30)
                                if isOn {
                                    Image(systemName: "checkmark")
                                        .font(.system(size: 12, weight: .heavy))
                                        .foregroundStyle(Theme.lime)
                                        .transition(.scale.combined(with: .opacity))
                                }
                            }

                            // Name + reps
                            VStack(alignment: .leading, spacing: 2) {
                                Text(item.name)
                                    .font(.body(14, weight: .semibold))
                                    .foregroundStyle(isOn ? Theme.muted : Theme.text)
                                    .strikethrough(isOn, color: Theme.muted.opacity(0.6))
                                Text("\(item.sets) × \(item.reps)")
                                    .font(.body(11))
                                    .foregroundStyle(Theme.lime.opacity(isOn ? 0.3 : 0.75))
                            }

                            Spacer()

                            // Info button — opens coaching notes sheet
                            Button {
                                detailItem = item
                            } label: {
                                Image(systemName: "info.circle")
                                    .font(.system(size: 16, weight: .regular))
                                    .foregroundStyle(Theme.muted.opacity(0.5))
                                    .frame(width: 36, height: 36)
                            }
                            .buttonStyle(.plain)
                        }
                        .padding(.horizontal, 16).padding(.vertical, 11)
                        .opacity(isOn ? 0.7 : 1)
                    }
                    .buttonStyle(PressScale())

                    if i < total - 1 {
                        Rectangle()
                            .fill(Theme.border.opacity(0.4))
                            .frame(height: 1)
                            .padding(.leading, 60)
                    }
                }

                // Bottom padding inside card
                Color.clear.frame(height: 6)
            }
        }
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 20))
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(allDone ? Theme.green.opacity(0.45) : Theme.border, lineWidth: 1)
        )
        .shadow(color: allDone ? Theme.green.opacity(0.08) : .clear, radius: 12)
        .onAppear {
            load()
            if allDone { collapsed = true }
        }
        .overlay {
            if showCelebration {
                CelebrationView { showCelebration = false }
            }
        }
        .sheet(item: $detailItem) { item in
            RehabDetailSheet(item: item)
                .presentationDetents([.medium, .large])
                .presentationDragIndicator(.visible)
        }
    }

    private func save() { AppState.defaults.set(Array(checked), forKey: todayKey) }
    private func load() { checked = Set(AppState.defaults.stringArray(forKey: todayKey) ?? []) }
}
