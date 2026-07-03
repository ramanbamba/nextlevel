import SwiftUI
import SwiftData

struct ContentView: View {
    @State private var onboarded = AppState.programStartDate != nil
    @AppStorage("selectedTab") private var selectedTab = 0
    @Environment(\.modelContext) private var modelContext
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        if onboarded {
            TabView(selection: $selectedTab) {
                TodayView().tabItem { Label("Today", systemImage: "house.fill") }.tag(0)
                SessionView().tabItem { Label("Train", systemImage: "play.fill") }.tag(1)
                ProgramListView().tabItem { Label("Program", systemImage: "list.clipboard.fill") }.tag(2)
                LogView().tabItem { Label("Log", systemImage: "chart.bar.fill") }.tag(3)
            }
            .background(Theme.bg)
            .task { _ = BackupManager.restoreIfEmpty(context: modelContext) }
            .onReceive(NotificationCenter.default.publisher(for: .resetApp)) { _ in
                onboarded = false
            }
            .onChange(of: scenePhase) { _, phase in
                // Back up whenever the app backgrounds — covers force-quit and between-session gaps.
                if phase == .background {
                    let all = (try? modelContext.fetch(FetchDescriptor<WorkoutSession>())) ?? []
                    BackupManager.backup(all)
                }
            }
        } else {
            OnboardingView { date in
                AppState.programStartDate = date
                onboarded = true
                PhoneSyncManager.shared.pushContext()
            }
        }
    }
}

extension Notification.Name {
    static let resetApp = Notification.Name("resetApp")
}

struct OnboardingView: View {
    var onCommit: (Date) -> Void
    @State private var startDate: Date = .now
    @State private var why = ""

    var body: some View {
        ZStack {
            Theme.bg.ignoresSafeArea()
            VStack(alignment: .leading, spacing: 24) {
                Spacer()
                Text("NEXT LEVEL")
                    .font(.body(13, weight: .bold))
                    .tracking(4)
                    .foregroundStyle(Theme.lime)
                Text("Eight weeks.\nBuilt around your wrist and your leg.")
                    .font(.heading(32))
                    .foregroundStyle(Theme.text)

                VStack(alignment: .leading, spacing: 8) {
                    Text("DAY 1").font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                    DatePicker("", selection: $startDate, displayedComponents: .date)
                        .datePickerStyle(.compact)
                        .labelsHidden()
                }

                VStack(alignment: .leading, spacing: 8) {
                    Text("WHY ARE YOU DOING THIS?").font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                    TextField("One sentence. It will find you on hard days.", text: $why, axis: .vertical)
                        .font(.body(15))
                        .padding(14)
                        .background(Theme.surface)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                }

                Button {
                    AppState.whyAnchor = why
                    onCommit(startDate)
                } label: {
                    Text("Commit to Protocol")
                        .font(.body(16, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 56)
                        .background(Theme.lime)
                        .foregroundStyle(Theme.bg)
                        .clipShape(RoundedRectangle(cornerRadius: 18))
                }
                Spacer()
            }
            .padding(24)
        }
    }
}
