import WidgetKit
import SwiftUI

// MARK: - Shared snapshot (mirror of the app's WidgetSnapshot)

struct Snapshot: Codable {
    var todayDay: String
    var week: Int
    var phase: Int
    var phaseLabel: String
    var setsLoggedToday: Int
    var sessionDoneToday: Bool
    var streakWeeks: Int
    var sessionsThisWeek: Int? = 0
    var rehabDoneToday: Bool? = false
    var volumeThisWeekKg: Int? = 0
    var steps: Int? = 0
    var activeKcal: Int? = 0
    var healthAsOf: Date? = nil
    // v4
    var streak: Int? = 0
    var identityTitle: String? = nil
    var hrv: Double? = nil
    var readiness: String? = nil       // "go" | "moderate" | "recover"
    var weightKg: Double? = nil
    var weight7dAvgKg: Double? = nil
    var lastPR: String? = nil
    var lastPRDate: Date? = nil
}

struct Entry: TimelineEntry {
    let date: Date
    let snap: Snapshot?
    var relevance: TimelineEntryRelevance? {
        guard let s = snap else { return nil }
        let hour = Calendar.current.component(.hour, from: date)
        let isTraining = ["push", "pull", "legs"].contains(s.todayDay)
        // Boost in the morning training window or right when session is done
        if s.sessionDoneToday { return TimelineEntryRelevance(score: 100) }
        if isTraining && (7...12).contains(hour) { return TimelineEntryRelevance(score: 80) }
        if isTraining && (13...20).contains(hour) { return TimelineEntryRelevance(score: 40) }
        return TimelineEntryRelevance(score: 10)
    }
}

struct Provider: TimelineProvider {
    func read() -> Snapshot? {
        guard let data = UserDefaults(suiteName: "group.com.ramanbamba.nextlevel")?
            .data(forKey: "widgetSnapshot") else { return nil }
        return try? JSONDecoder().decode(Snapshot.self, from: data)
    }

    func placeholder(in context: Context) -> Entry {
        Entry(date: .now, snap: Snapshot(todayDay: "push", week: 3, phase: 2, phaseLabel: "Volume",
                                         setsLoggedToday: 0, sessionDoneToday: false, streakWeeks: 2,
                                         sessionsThisWeek: 2, rehabDoneToday: true, volumeThisWeekKg: 4200,
                                         steps: 5400, activeKcal: 320, healthAsOf: .now))
    }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(Entry(date: .now, snap: read()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        // Hourly refresh keeps the coach line time-relevant even without new data.
        completion(Timeline(entries: [Entry(date: .now, snap: read())],
                            policy: .after(.now.addingTimeInterval(3600))))
    }
}

// MARK: - The coach's one line

func coachLine(_ snap: Snapshot?, at date: Date = .now) -> String {
    guard let s = snap else { return "Open the app to sync." }
    let hour = Calendar.current.component(.hour, from: date)
    let steps = s.steps ?? 0
    let kcal = s.activeKcal ?? 0
    let isTraining = ["push", "pull", "legs"].contains(s.todayDay)

    if s.sessionDoneToday {
        if steps >= 8000 { return "Session + \(fmt(steps)) steps. Elite day." }
        if kcal >= 400 { return "\(kcal) kcal torched. Now eat protein." }
        return "Banked. A walk would finish the day off."
    }
    if s.todayDay == "rest" {
        if steps >= 8000 { return "\(fmt(steps)) steps on a rest day. Recovery done right." }
        if s.rehabDoneToday == true { return "Rehab ✓. Keep the legs moving." }
        if hour >= 10 { return "Rest day — rehab first, then walk." }
        return "Rest day. Five rehab moves, four minutes."
    }
    // Training day, not yet trained
    if hour < 9 { return "\(s.todayDay.capitalized) day. Rehab, collagen, then go." }
    if hour < 12 { return "Collagen window. Train in ~45 min." }
    if hour < 18 {
        if steps < 3000 { return "Quiet day so far — the gym fixes that." }
        return "\(fmt(steps)) steps banked. The iron is waiting."
    }
    return "Still time. 80% beats zero. Go."
}

private func fmt(_ n: Int) -> String {
    n >= 1000 ? String(format: "%.1fk", Double(n) / 1000).replacingOccurrences(of: ".0k", with: "k") : "\(n)"
}

func shortNum(_ n: Int) -> String { fmt(n) }

// MARK: - Design language

private let lime   = Color(red: 200/255, green: 241/255, blue: 53/255)
private let bg     = Color(red: 0.047, green: 0.047, blue: 0.043)
private let surf   = Color(red: 0.11, green: 0.11, blue: 0.10)
private let txt    = Color(red: 0.91, green: 0.89, blue: 0.85)
private let dim    = Color(white: 0.42)
private let green  = Color(red: 0.24, green: 0.81, blue: 0.42)
private let orange = Color(red: 0.94, green: 0.44, blue: 0.19)

private func icon(for day: String) -> String {
    switch day {
    case "push":   return "dumbbell.fill"
    case "pull":   return "figure.strengthtraining.traditional"
    case "legs":   return "figure.cross.training"
    case "cardio": return "figure.walk.motion"
    default:       return "moon.zzz.fill"
    }
}

private func accent(for day: String) -> Color {
    switch day {
    case "rest":   return dim
    case "cardio": return green
    default:       return lime
    }
}

// The week as four session slots (push, pull, legs, cardio)
private let weekSlots = ["push", "pull", "legs", "cardio"]

// MARK: - Small: rings that mean something

struct SmallTodayView: View {
    let entry: Entry

    var body: some View {
        let snap = entry.snap
        let day = snap?.todayDay ?? "rest"
        let done = snap?.sessionDoneToday ?? false
        let color = done ? green : accent(for: day)
        let stepsP = min(Double(snap?.steps ?? 0) / 8000, 1)
        let kcalP = min(Double(snap?.activeKcal ?? 0) / 500, 1)

        VStack(spacing: 6) {
            ZStack {
                // Outer: training ring (fills green when session banked)
                ring(progress: done ? 1 : 0.001, color: green, width: 6, size: 96)
                // Middle: steps (lime)
                ring(progress: stepsP, color: lime, width: 6, size: 76)
                // Inner: active kcal (orange)
                ring(progress: kcalP, color: orange, width: 6, size: 56)

                Image(systemName: done ? "checkmark" : icon(for: day))
                    .font(.system(size: 17, weight: .heavy))
                    .foregroundStyle(color)
                    .shadow(color: color.opacity(day == "rest" ? 0 : 0.6), radius: 7)
            }

            HStack(spacing: 10) {
                HStack(spacing: 3) {
                    Image(systemName: "figure.walk").font(.system(size: 11, weight: .bold)).foregroundStyle(lime)
                    Text(short(snap?.steps ?? 0))
                        .font(.system(size: 15, weight: .heavy, design: .rounded)).foregroundStyle(txt)
                }
                HStack(spacing: 3) {
                    Image(systemName: "flame.fill").font(.system(size: 11, weight: .bold)).foregroundStyle(orange)
                    Text("\(snap?.activeKcal ?? 0)")
                        .font(.system(size: 15, weight: .heavy, design: .rounded)).foregroundStyle(txt)
                }
            }
        }
        .containerBackground(bg, for: .widget)
    }

    private func ring(progress: Double, color: Color, width: CGFloat, size: CGFloat) -> some View {
        ZStack {
            Circle().stroke(color.opacity(0.18), lineWidth: width)
            Circle()
                .trim(from: 0, to: max(progress, 0.001))
                .stroke(color, style: StrokeStyle(lineWidth: width, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
        .frame(width: size, height: size)
    }

    private func short(_ n: Int) -> String {
        n >= 1000 ? String(format: "%.1fk", Double(n) / 1000).replacingOccurrences(of: ".0k", with: "k") : "\(n)"
    }
}

// MARK: - Medium: mission control

struct MediumCommandView: View {
    let entry: Entry

    var body: some View {
        let snap = entry.snap
        let day = snap?.todayDay ?? "rest"
        let done = snap?.sessionDoneToday ?? false
        let color = done ? green : accent(for: day)
        let sessions = snap?.sessionsThisWeek ?? 0

        HStack(spacing: 18) {
            // Left: today as an object
            ZStack {
                Circle().stroke(surf, lineWidth: 6)
                Circle()
                    .trim(from: 0, to: done ? 1 : 0.001)
                    .stroke(green, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                Image(systemName: done ? "checkmark" : icon(for: day))
                    .font(.system(size: 26, weight: .bold))
                    .foregroundStyle(color)
                    .shadow(color: color.opacity(day == "rest" ? 0 : 0.6), radius: 9)
            }
            .frame(width: 72, height: 72)

            // Right: the week, visualised
            VStack(alignment: .leading, spacing: 9) {
                // Phase arc: 8 ticks
                HStack(spacing: 3) {
                    ForEach(1...8, id: \.self) { w in
                        Capsule()
                            .fill(w < (snap?.week ?? 1) ? lime.opacity(0.45)
                                  : w == (snap?.week ?? 1) ? lime : surf)
                            .frame(height: w == (snap?.week ?? 1) ? 6 : 4)
                    }
                }

                // Sessions this week: four slots with day glyphs
                HStack(spacing: 8) {
                    ForEach(0..<4, id: \.self) { i in
                        ZStack {
                            Circle()
                                .fill(i < sessions ? lime : surf)
                                .frame(width: 26, height: 26)
                            Image(systemName: icon(for: weekSlots[i]))
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(i < sessions ? bg : dim)
                        }
                    }
                    Spacer()
                }

                // Health micro-stats + readiness dot
                HStack(spacing: 10) {
                    // Readiness dot
                    if let r = snap?.readiness {
                        let dotColor: Color = r == "go" ? green : r == "moderate" ? orange : Color.red
                        Circle().fill(dotColor).frame(width: 7, height: 7)
                    }
                    Label(shortNum(snap?.steps ?? 0), systemImage: "figure.walk")
                        .font(.system(size: 10, weight: .bold)).foregroundStyle(lime.opacity(0.85))
                    Label("\(snap?.activeKcal ?? 0)", systemImage: "flame.fill")
                        .font(.system(size: 10, weight: .bold)).foregroundStyle(orange.opacity(0.9))
                    if snap?.rehabDoneToday == true {
                        Image(systemName: "checkmark.circle.fill")
                            .font(.system(size: 10, weight: .bold)).foregroundStyle(green)
                    }
                    Spacer()
                    // Streak
                    if let s = snap?.streak, s > 0 {
                        HStack(spacing: 2) {
                            Image(systemName: "flame.fill").font(.system(size: 9, weight: .bold)).foregroundStyle(orange)
                            Text("\(s)").font(.system(size: 11, weight: .heavy, design: .rounded)).foregroundStyle(txt)
                        }
                    }
                }

                // Identity title OR coach line
                if let title = snap?.identityTitle {
                    Text(title)
                        .font(.system(size: 11, weight: .bold)).tracking(0.5)
                        .foregroundStyle(lime.opacity(0.8))
                        .lineLimit(1)
                }
                Text(coachLine(snap, at: entry.date))
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(txt)
                    .lineLimit(1).minimumScaleFactor(0.8)
            }
        }
        .containerBackground(bg, for: .widget)
    }
}

// MARK: - Lock screen: circular

struct CircularView: View {
    let entry: Entry

    var body: some View {
        let snap = entry.snap
        let day = snap?.todayDay ?? "rest"
        let done = snap?.sessionDoneToday ?? false
        let sessions = Double(snap?.sessionsThisWeek ?? 0)

        Gauge(value: done ? sessions : max(sessions, 0.02), in: 0...4) {
            EmptyView()
        } currentValueLabel: {
            Image(systemName: done ? "checkmark" : icon(for: day))
                .font(.system(size: 17, weight: .bold))
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .containerBackground(.clear, for: .widget)
    }
}

// MARK: - Lock screen: rectangular

struct RectangularView: View {
    let entry: Entry

    var body: some View {
        let snap = entry.snap
        let day = snap?.todayDay ?? "rest"
        let done = snap?.sessionDoneToday ?? false

        HStack(spacing: 9) {
            Image(systemName: done ? "checkmark.circle.fill" : icon(for: day))
                .font(.system(size: 24, weight: .bold))
            VStack(alignment: .leading, spacing: 2) {
                Text(done ? "Done · W\(snap?.week ?? 1)" : "\(day.capitalized) · W\(snap?.week ?? 1)")
                    .font(.system(size: 15, weight: .heavy, design: .rounded))
                    .lineLimit(1).minimumScaleFactor(0.8)
                HStack(spacing: 7) {
                    HStack(spacing: 2) {
                        Image(systemName: "figure.walk").font(.system(size: 10, weight: .bold))
                        Text(shortNum(snap?.steps ?? 0))
                            .font(.system(size: 13, weight: .bold, design: .rounded))
                    }
                    HStack(spacing: 2) {
                        Image(systemName: "flame.fill").font(.system(size: 10, weight: .bold))
                        Text("\(snap?.activeKcal ?? 0)")
                            .font(.system(size: 13, weight: .bold, design: .rounded))
                    }
                }
                .foregroundStyle(.secondary)
                .lineLimit(1)
            }
            Spacer(minLength: 0)
        }
        .containerBackground(.clear, for: .widget)
    }
}

// MARK: - Lock screen: inline (above the clock)

struct InlineView: View {
    let entry: Entry
    var body: some View {
        let snap = entry.snap
        let day = snap?.todayDay ?? "rest"
        Label(
            snap?.sessionDoneToday == true ? "Done · W\(snap?.week ?? 1)" : "\(day.capitalized) · W\(snap?.week ?? 1)",
            systemImage: snap?.sessionDoneToday == true ? "checkmark" : icon(for: day)
        )
        .containerBackground(.clear, for: .widget)
    }
}

// MARK: - Widget definitions

@main
struct NextLevelWidgetBundle: WidgetBundle {
    var body: some Widget {
        TodayWidget()
        WeekWidget()
        LockWidget()
        SessionLiveActivity()
    }
}

struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NextLevelToday", provider: Provider()) { entry in
            SmallTodayView(entry: entry)
        }
        .configurationDisplayName("Today")
        .description("Today's training, as one glance.")
        .supportedFamilies([.systemSmall])
    }
}

struct WeekWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NextLevelWeek", provider: Provider()) { entry in
            MediumCommandView(entry: entry)
        }
        .configurationDisplayName("This Week")
        .description("The week's sessions, phase arc, and volume.")
        .supportedFamilies([.systemMedium])
    }
}

struct LockWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NextLevelLock", provider: Provider()) { entry in
            LockEntryView(entry: entry)
        }
        .configurationDisplayName("Lock Screen")
        .description("Today's training on your lock screen.")
        .supportedFamilies([.accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct LockEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry

    var body: some View {
        switch family {
        case .accessoryCircular:    CircularView(entry: entry)
        case .accessoryRectangular: RectangularView(entry: entry)
        default:                    InlineView(entry: entry)
        }
    }
}
