import SwiftUI
import SwiftData

struct LogView: View {
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]
    @Environment(\.modelContext) private var context
    @State private var showSettings = false

    private var totalVolume: Int { Int(sessions.reduce(0) { $0 + $1.totalVolumeKg }) }
    private var streak: Int { HabitEngine.showUpStreak(sessions: sessions, startDate: AppState.programStartDate) }
    private var week: Int { Program.currentWeek() }

    private var thisWeekVolume: Double {
        guard let start = AppState.programStartDate else { return 0 }
        let cal = Calendar.current
        let weekStart = cal.date(byAdding: .day, value: (week - 1) * 7, to: cal.startOfDay(for: start))!
        return sessions.filter { $0.date >= weekStart }.reduce(0) { $0 + $1.totalVolumeKg }
    }

    private var lastWeekVolume: Double {
        guard let start = AppState.programStartDate else { return 0 }
        let cal = Calendar.current
        let thisWeekStart = cal.date(byAdding: .day, value: (week - 1) * 7, to: cal.startOfDay(for: start))!
        let lastWeekStart = cal.date(byAdding: .day, value: -7, to: thisWeekStart)!
        return sessions.filter { $0.date >= lastWeekStart && $0.date < thisWeekStart }.reduce(0) { $0 + $1.totalVolumeKg }
    }

    // Volume per program week for the bar chart
    private var weeklyVolumes: [Double] {
        guard let start = AppState.programStartDate else { return Array(repeating: 0, count: 8) }
        let cal = Calendar.current
        return (0..<8).map { w in
            let wStart = cal.date(byAdding: .day, value: w * 7, to: cal.startOfDay(for: start))!
            let wEnd = cal.date(byAdding: .day, value: 7, to: wStart)!
            return sessions.filter { $0.date >= wStart && $0.date < wEnd }.reduce(0) { $0 + $1.totalVolumeKg }
        }
    }

    // Personal bests: best e1RM per exercise across all sessions
    private var personalBests: [(name: String, e1RM: Double)] {
        func e1RM(_ s: LoggedSet) -> Double { s.weight * (1 + Double(s.reps) / 30) }
        var bests: [String: Double] = [:]
        for s in sessions.flatMap(\.sets) where s.weight > 0 {
            bests[s.exerciseId] = max(bests[s.exerciseId] ?? 0, e1RM(s))
        }
        return bests
            .compactMap { id, rm -> (String, Double)? in
                guard let name = Program.allExercises.first(where: { $0.id == id })?.name else { return nil }
                return (name, rm)
            }
            .sorted { $0.1 > $1.1 }
            .prefix(5)
            .map { $0 }
    }

    @State private var confirmDeleteAll = false
    @State private var showAllSessions = false

    var body: some View {
        NavigationStack {
            List {
                // ── Stats row ────────────────────────────────────────────
                Section {
                    HStack(spacing: 10) {
                        statCard("\(totalVolume)", "KG TOTAL")
                        statCard("\(sessions.count)", "SESSIONS")
                        statCard("\(streak)", "STREAK")
                        if lastWeekVolume > 0 {
                            let trend = thisWeekVolume / lastWeekVolume
                            let sign = trend >= 1 ? "+" : ""
                            statCard("\(sign)\(Int((trend - 1) * 100))%", "VS LAST WK",
                                     color: trend >= 1 ? Theme.green : Theme.orange)
                        }
                    }
                }
                .listRowBackground(Color.clear)
                .listRowSeparator(.hidden)
                .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 0, trailing: 16))

                // ── Weekly volume chart ───────────────────────────────────
                if weeklyVolumes.contains(where: { $0 > 0 }) {
                    Section {
                        WeeklyVolumeChart(volumes: weeklyVolumes, currentWeek: week)
                    }
                    .listRowBackground(Color.clear)
                    .listRowSeparator(.hidden)
                    .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
                }

                // ── Personal bests ────────────────────────────────────────
                if !personalBests.isEmpty {
                    Section {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("PERSONAL BESTS")
                                .font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.orange)
                            ForEach(personalBests, id: \.name) { pb in
                                HStack {
                                    Image(systemName: "trophy.fill")
                                        .font(.system(size: 12, weight: .bold)).foregroundStyle(Theme.orange)
                                    Text(pb.name)
                                        .font(.body(14, weight: .semibold)).foregroundStyle(Theme.text)
                                        .lineLimit(1)
                                    Spacer()
                                    Text(String(format: "%.1f kg e1RM", pb.e1RM))
                                        .font(.system(size: 13, weight: .heavy, design: .rounded))
                                        .foregroundStyle(Theme.orange)
                                }
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .card()
                    }
                    .listRowBackground(Color.clear)
                    .listRowSeparator(.hidden)
                    .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
                }

                // ── Sessions ──────────────────────────────────────────────
                if sessions.isEmpty {
                    Section {
                        Text("No sessions yet. The log starts when you do.")
                            .font(.body(14)).foregroundStyle(Theme.muted)
                            .frame(maxWidth: .infinity).padding(.vertical, 40)
                            .multilineTextAlignment(.center)
                    }
                    .listRowBackground(Color.clear)
                    .listRowSeparator(.hidden)
                    .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
                } else {
                    Section {
                        ForEach(showAllSessions ? Array(sessions) : Array(sessions.prefix(30))) { s in
                            NavigationLink(value: s.id) {
                                SessionCard(session: s)
                            }
                            .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                                Button(role: .destructive) {
                                    context.delete(s)
                                    try? context.save()
                                    let remaining = sessions.filter { $0.id != s.id }
                                    BackupManager.backup(remaining)
                                } label: {
                                    Label("Delete", systemImage: "trash")
                                }
                            }
                        }
                        if sessions.count > 30 && !showAllSessions {
                            Button {
                                withAnimation(.spring(duration: 0.35)) { showAllSessions = true }
                            } label: {
                                Text("Show all \(sessions.count) sessions")
                                    .font(.body(13, weight: .semibold))
                                    .foregroundStyle(Theme.muted)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 14)
                            }
                            .listRowBackground(Color.clear)
                            .listRowSeparator(.hidden)
                        }
                    } header: {
                        Text("SESSIONS")
                            .font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                    }
                    .listRowBackground(Color.clear)
                    .listRowSeparator(.hidden)
                    .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 4, trailing: 16))
                }
            }
            .listStyle(.plain)
            .scrollContentBackground(.hidden)
            .background(Theme.bg)
            .navigationTitle("Log")
            .toolbarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    if !sessions.isEmpty {
                        Button {
                            confirmDeleteAll = true
                        } label: {
                            Image(systemName: "trash")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundStyle(Theme.red.opacity(0.8))
                        }
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button { showSettings = true } label: {
                        Image(systemName: "gearshape.fill")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundStyle(Theme.muted)
                    }
                }
            }
            .confirmationDialog("Delete all \(sessions.count) sessions?", isPresented: $confirmDeleteAll, titleVisibility: .visible) {
                Button("Delete All Sessions", role: .destructive) {
                    for s in sessions { context.delete(s) }
                    try? context.save()
                    BackupManager.backup([])   // keep backup in sync so restore won't resurrect deleted data
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("This cannot be undone. Your program start date and settings are not affected.")
            }
            .navigationDestination(for: UUID.self) { id in
                if let s = sessions.first(where: { $0.id == id }) { SessionDetailView(session: s) }
            }
            .sheet(isPresented: $showSettings) {
                SettingsSheet(sessions: Array(sessions), context: context, isPresented: $showSettings)
                    .presentationDetents([.medium])
                    .presentationDragIndicator(.visible)
            }
        }
    }

    private func statCard(_ value: String, _ label: String, color: Color = Theme.text) -> some View {
        VStack(spacing: 4) {
            Text(value).font(.heading(20)).foregroundStyle(color)
            Text(label).font(.body(9, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
        }
        .frame(maxWidth: .infinity).padding(.vertical, 14)
        .background(Theme.surface).clipShape(RoundedRectangle(cornerRadius: 14))
    }
}

// MARK: - Session card

struct SessionCard: View {
    let session: WorkoutSession

    private var dayBadge: String {
        switch session.day {
        case "push":   return "PUSH"
        case "pull":   return "PULL"
        case "legs":   return "LEGS"
        case "cardio": return "WALK"
        default:       return "REST"
        }
    }

    private var moodIcon: (String, Color)? {
        switch session.mood {
        case "fire":  return ("flame.fill", Theme.orange)
        case "good":  return ("hand.thumbsup.fill", Theme.green)
        case "meh":   return ("minus.circle.fill", Theme.muted)
        case "rough": return ("cloud.rain.fill", Theme.blue)
        default: return nil
        }
    }

    var body: some View {
        HStack(spacing: 12) {
            VStack(spacing: 4) {
                Text(dayBadge)
                    .font(.body(10, weight: .heavy)).tracking(1)
                    .foregroundStyle(Theme.bg)
                    .frame(width: 44, height: 44)
                    .background(Theme.lime)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                if let (icon, color) = moodIcon {
                    Image(systemName: icon)
                        .font(.system(size: 11, weight: .bold)).foregroundStyle(color)
                }
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(session.date.formatted(.dateTime.weekday(.wide).day().month(.abbreviated)))
                    .font(.body(14, weight: .semibold)).foregroundStyle(Theme.text)
                HStack(spacing: 10) {
                    Text("\(Int(session.totalVolumeKg)) kg")
                    Text("·")
                    Text("\(session.sets.count) sets")
                    Text("·")
                    Text("\(session.durationMinutes) min")
                }
                .font(.body(12)).foregroundStyle(Theme.muted)
                if !session.journal.isEmpty {
                    Text(session.journal)
                        .font(.body(12)).italic().foregroundStyle(Theme.muted)
                        .lineLimit(1)
                }
            }

            Spacer()

            HStack(spacing: 6) {
                if session.healthKitSynced {
                    Image(systemName: "heart.fill").font(.system(size: 11)).foregroundStyle(Theme.red)
                }
                Image(systemName: "chevron.right").font(.system(size: 11)).foregroundStyle(Theme.muted)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .card()
    }
}

// MARK: - Weekly volume chart

struct WeeklyVolumeChart: View {
    let volumes: [Double]
    let currentWeek: Int

    var body: some View {
        let maxV = volumes.max() ?? 1

        VStack(alignment: .leading, spacing: 8) {
            Text("WEEKLY VOLUME")
                .font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)

            HStack(alignment: .bottom, spacing: 6) {
                ForEach(0..<8, id: \.self) { i in
                    let vol = volumes[i]
                    let fraction = maxV > 0 ? vol / maxV : 0
                    let isCurrent = (i + 1) == currentWeek
                    let isPast = (i + 1) < currentWeek

                    VStack(spacing: 4) {
                        if vol > 0 {
                            Text(shortKg(vol))
                                .font(.system(size: 9, weight: .bold, design: .rounded))
                                .foregroundStyle(isCurrent ? Theme.lime : Theme.muted)
                        }
                        RoundedRectangle(cornerRadius: 4)
                            .fill(isCurrent ? Theme.lime :
                                  isPast ? Theme.lime.opacity(0.35) : Theme.surface2)
                            .frame(height: max(4, 80 * fraction))
                            .frame(maxWidth: .infinity)
                        Text("W\(i + 1)")
                            .font(.system(size: 9, weight: .bold, design: .rounded))
                            .foregroundStyle(isCurrent ? Theme.lime : Theme.muted)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .frame(height: 110, alignment: .bottom)
        }
        .padding(.horizontal, 16).padding(.vertical, 14)
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.border, lineWidth: 1))
    }

    private func shortKg(_ v: Double) -> String {
        v >= 1000 ? String(format: "%.0fk", v / 1000) : "\(Int(v))"
    }
}

// MARK: - Session detail

struct SessionDetailView: View {
    let session: WorkoutSession

    private var grouped: [(String, [LoggedSet])] {
        Dictionary(grouping: session.sets, by: \.exerciseId)
            .map { entry in
                let name = Program.allExercises.first { $0.id == entry.key }?.name ?? entry.key
                return (name, entry.value)
            }
            .sorted { $0.1.first!.timestamp < $1.1.first!.timestamp }
    }

    private var moodIcon: (String, Color)? {
        switch session.mood {
        case "fire":  return ("flame.fill", Theme.orange)
        case "good":  return ("hand.thumbsup.fill", Theme.green)
        case "meh":   return ("minus.circle.fill", Theme.muted)
        case "rough": return ("cloud.rain.fill", Theme.blue)
        default: return nil
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if moodIcon != nil || !session.journal.isEmpty {
                    HStack(spacing: 12) {
                        if let (icon, color) = moodIcon {
                            Image(systemName: icon)
                                .font(.system(size: 18, weight: .bold)).foregroundStyle(color)
                        }
                        if !session.journal.isEmpty {
                            Text("\u{201C}\(session.journal)\u{201D}")
                                .font(.body(14)).italic().foregroundStyle(Theme.text)
                        }
                        Spacer()
                    }
                    .frame(maxWidth: .infinity, alignment: .leading).card()
                }

                // Stats
                HStack(spacing: 10) {
                    miniStat("\(Int(session.totalVolumeKg)) kg", "VOLUME")
                    miniStat("\(session.sets.count)", "SETS")
                    miniStat("\(session.durationMinutes) min", "DURATION")
                }

                ForEach(grouped, id: \.0) { name, sets in
                    VStack(alignment: .leading, spacing: 8) {
                        Text(name).font(.body(15, weight: .bold)).foregroundStyle(Theme.text)
                        ForEach(sets, id: \.timestamp) { s in
                            HStack {
                                Text("\(s.weight.formatted()) kg × \(s.reps) reps")
                                    .font(.body(14)).foregroundStyle(Theme.muted)
                                Spacer()
                                if s.pain > 0 {
                                    Text("pain \(s.pain)/10")
                                        .font(.body(12, weight: .bold))
                                        .foregroundStyle(s.pain > 3 ? Theme.red : Theme.orange)
                                }
                            }
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading).card()
                }
            }
            .padding(16)
        }
        .background(Theme.bg)
        .navigationTitle("\(session.day.capitalized) · \(session.date.formatted(.dateTime.day().month(.abbreviated)))")
        .toolbarTitleDisplayMode(.inline)
    }

    private func miniStat(_ value: String, _ label: String) -> some View {
        VStack(spacing: 3) {
            Text(value).font(.body(15, weight: .heavy)).foregroundStyle(Theme.text)
            Text(label).font(.body(9, weight: .bold)).tracking(1.5).foregroundStyle(Theme.muted)
        }
        .frame(maxWidth: .infinity).padding(.vertical, 12)
        .background(Theme.surface).clipShape(RoundedRectangle(cornerRadius: 12))
    }
}

// MARK: - Settings / Reset sheet

struct SettingsSheet: View {
    let sessions: [WorkoutSession]
    let context: ModelContext
    @Binding var isPresented: Bool
    @State private var confirmReset = false
    @State private var showShareSheet = false
    @State private var shareItems: [Any] = []

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("SETTINGS")
                .font(.body(11, weight: .bold)).tracking(3).foregroundStyle(Theme.muted)
                .padding(.horizontal, 24).padding(.top, 28).padding(.bottom, 20)

            // Re-sign countdown + reset button
            HStack(spacing: 14) {
                Image(systemName: "key.fill")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(AppState.daysUntilExpiry <= 1 ? Theme.red : Theme.blue)
                    .frame(width: 32)
                VStack(alignment: .leading, spacing: 3) {
                    Text("Cert expires in \(AppState.daysUntilExpiry) day\(AppState.daysUntilExpiry == 1 ? "" : "s")")
                        .font(.body(14, weight: .semibold)).foregroundStyle(Theme.text)
                    Text("Plug in → Xcode → Cmd+R. Never delete the app.")
                        .font(.body(12)).foregroundStyle(Theme.muted)
                }
                Spacer()
                Button("Re-signed") {
                    AppState.signedDate = Date()
                }
                .font(.body(12, weight: .bold))
                .padding(.horizontal, 10).padding(.vertical, 6)
                .background(Theme.surface2).foregroundStyle(Theme.lime)
                .clipShape(Capsule())
            }
            .padding(.horizontal, 24).padding(.bottom, 16)

            // Share backup
            Button {
                let url = BackupManager.url
                if FileManager.default.fileExists(atPath: url.path) {
                    shareItems = [url]
                    showShareSheet = true
                }
            } label: {
                HStack(spacing: 14) {
                    Image(systemName: "square.and.arrow.up")
                        .font(.system(size: 16, weight: .bold)).foregroundStyle(Theme.blue)
                        .frame(width: 32)
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Share Backup")
                            .font(.body(14, weight: .semibold)).foregroundStyle(Theme.text)
                        Text("Email or AirDrop the session JSON. Restores automatically on reinstall.")
                            .font(.body(12)).foregroundStyle(Theme.muted)
                    }
                    Spacer()
                }
                .padding(.horizontal, 24).padding(.vertical, 14)
            }
            .buttonStyle(PressScale())
            .sheet(isPresented: $showShareSheet) {
                ShareSheet(items: shareItems)
                    .presentationDetents([.medium, .large])
            }

            Divider().background(Theme.border).padding(.horizontal, 24)

            // Start Over
            Button {
                confirmReset = true
            } label: {
                HStack(spacing: 14) {
                    Image(systemName: "arrow.counterclockwise")
                        .font(.system(size: 16, weight: .bold)).foregroundStyle(Theme.red)
                        .frame(width: 32)
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Start Over — Week 1, Day 1")
                            .font(.body(14, weight: .semibold)).foregroundStyle(Theme.red)
                        Text("Resets program start date to today. Clears all session history.")
                            .font(.body(12)).foregroundStyle(Theme.muted)
                    }
                    Spacer()
                    Image(systemName: "chevron.right").font(.system(size: 12)).foregroundStyle(Theme.muted)
                }
                .padding(.horizontal, 24).padding(.vertical, 20)
            }
            .buttonStyle(PressScale())
            .confirmationDialog("Start Over?", isPresented: $confirmReset, titleVisibility: .visible) {
                Button("Reset to Week 1, Day 1", role: .destructive) {
                    performReset()
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("This deletes all \(sessions.count) sessions and resets the program to today. Your backup file in the Files app is unaffected.")
            }

            Spacer()
        }
        .background(Theme.bg.ignoresSafeArea())
    }

    private func performReset() {
        for s in sessions { context.delete(s) }
        try? context.save()
        AppState.programStartDate = Date()
        AppState.whyAnchor = ""
        isPresented = false
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            NotificationCenter.default.post(name: .resetApp, object: nil)
        }
    }
}

// MARK: - UIActivityViewController wrapper

struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ uvc: UIActivityViewController, context: Context) {}
}
