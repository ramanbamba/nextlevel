import SwiftUI

// Daily supplement stack — Today tab.
// Flat list ordered by time. The row that's active right now gets a full-row highlight.
// Checked state resets at midnight.

struct SuppItem: Identifiable {
    let id: String
    let name: String
    let icon: String
    let color: Color
    let timeLabel: String               // shown right-aligned, e.g. "8am" or "3pm"
    let activeHours: ClosedRange<Int>
    let trainingDayOnly: Bool
    let postWorkoutOnly: Bool
}

private let allItems: [SuppItem] = [
    SuppItem(id: "creatine",  name: "Creatine",          icon: "c.circle.fill",
             color: Color(red: 0.29, green: 0.56, blue: 1),    timeLabel: "8am",
             activeHours: 7...10,  trainingDayOnly: false, postWorkoutOnly: false),
    SuppItem(id: "fishoil",   name: "Multi + Fish Oil",  icon: "drop.fill",
             color: Color(red: 0.24, green: 0.81, blue: 0.42), timeLabel: "12:30pm",
             activeHours: 11...14, trainingDayOnly: false, postWorkoutOnly: false),
    SuppItem(id: "collagen",  name: "Collagen + Vit C",  icon: "bolt.fill",
             color: Color(red: 0.94, green: 0.44, blue: 0.19), timeLabel: "3pm",
             activeHours: 13...16, trainingDayOnly: true,  postWorkoutOnly: false),
    SuppItem(id: "whey",      name: "Whey",              icon: "figure.strengthtraining.functional",
             color: Color(red: 0.78, green: 0.95, blue: 0.21), timeLabel: "post-session",
             activeHours: 0...23,  trainingDayOnly: true,  postWorkoutOnly: true),
    SuppItem(id: "magnesium", name: "Magnesium",         icon: "moon.fill",
             color: Color(red: 0.60, green: 0.40, blue: 0.90), timeLabel: "9pm",
             activeHours: 20...23, trainingDayOnly: false, postWorkoutOnly: false),
]

struct SupplementChecklist: View {
    let isTrainingDay: Bool
    let sessionDoneToday: Bool

    @State private var checked: Set<String> = []

    private var todayKey: String {
        "supp-" + Calendar.current.startOfDay(for: .now)
            .formatted(.iso8601.year().month().day())
    }

    private var visibleItems: [SuppItem] {
        allItems.filter {
            if $0.trainingDayOnly && !isTrainingDay { return false }
            if $0.postWorkoutOnly && !sessionDoneToday { return false }
            return true
        }
    }

    private var checkedCount: Int { visibleItems.filter { checked.contains($0.id) }.count }
    private var allDone: Bool { checkedCount == visibleItems.count }

    private func isNow(_ item: SuppItem) -> Bool {
        guard !item.postWorkoutOnly else { return false }
        return item.activeHours.contains(Calendar.current.component(.hour, from: .now))
    }

    var body: some View {
        VStack(spacing: 0) {

            // ── Header ────────────────────────────────────────────────
            HStack(spacing: 10) {
                Image(systemName: allDone ? "checkmark.circle.fill" : "pills.fill")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(allDone ? Theme.green : Theme.blue)
                    .frame(width: 36, height: 36)
                    .background(allDone ? Theme.green.opacity(0.15) : Theme.surface2)
                    .clipShape(Circle())
                    .contentTransition(.symbolEffect(.replace))

                Text("Daily Stack")
                    .font(.body(15, weight: .bold)).foregroundStyle(Theme.text)

                Spacer()

                Text("\(checkedCount)/\(visibleItems.count)")
                    .font(.system(size: 13, weight: .heavy, design: .rounded))
                    .foregroundStyle(allDone ? Theme.green : Theme.muted)
            }
            .padding(.horizontal, 16).padding(.vertical, 14)

            Rectangle().fill(Theme.border.opacity(0.5)).frame(height: 1)

            // ── Items ─────────────────────────────────────────────────
            ForEach(visibleItems) { item in
                let isChecked = checked.contains(item.id)
                let isActive = isNow(item)

                Button {
                    withAnimation(.spring(duration: 0.25)) {
                        if isChecked { checked.remove(item.id) } else { checked.insert(item.id) }
                    }
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                    save()
                } label: {
                    HStack(spacing: 14) {

                        // Checkbox circle
                        ZStack {
                            Circle()
                                .strokeBorder(isChecked ? item.color : (isActive ? item.color.opacity(0.5) : Theme.border),
                                              lineWidth: 1.5)
                                .background(Circle().fill(isChecked ? item.color.opacity(0.18) : .clear))
                                .frame(width: 30, height: 30)
                            if isChecked {
                                Image(systemName: "checkmark")
                                    .font(.system(size: 12, weight: .heavy))
                                    .foregroundStyle(item.color)
                                    .transition(.scale.combined(with: .opacity))
                            } else {
                                Image(systemName: item.icon)
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundStyle(isActive ? item.color : Theme.muted.opacity(0.4))
                            }
                        }

                        // Name
                        Text(item.name)
                            .font(.body(14, weight: isActive && !isChecked ? .semibold : .regular))
                            .foregroundStyle(isChecked ? Theme.muted.opacity(0.5) : isActive ? Theme.text : Theme.muted)
                            .strikethrough(isChecked, color: Theme.muted.opacity(0.4))

                        Spacer()

                        // Time tag
                        Text(item.timeLabel)
                            .font(.body(11, weight: .semibold))
                            .foregroundStyle(isActive && !isChecked ? item.color : Theme.muted.opacity(0.4))
                    }
                    .padding(.horizontal, 16).padding(.vertical, 13)
                    // Full-row NOW highlight — the only decoration needed
                    .background(isActive && !isChecked ? item.color.opacity(0.06) : .clear)
                }
                .buttonStyle(PressScale())
            }

            Color.clear.frame(height: 4)
        }
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 20))
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(allDone ? Theme.green.opacity(0.3) : Theme.border, lineWidth: 1)
        )
        .onAppear(perform: load)
    }

    private func save() { AppState.defaults.set(Array(checked), forKey: todayKey) }
    private func load() { checked = Set(AppState.defaults.stringArray(forKey: todayKey) ?? []) }
}
