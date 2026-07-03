import SwiftUI
import SwiftData

@main
struct NextLevelApp: App {
    let container: ModelContainer = {
        // Store the database inside the App Group so a future widget/watch target can read it,
        // and so it survives weekly free-account re-signs (as long as the app isn't deleted).
        let groupURL = FileManager.default
            .containerURL(forSecurityApplicationGroupIdentifier: "group.com.ramanbamba.nextlevel")!
            .appendingPathComponent("NextLevel.sqlite")
        let config = ModelConfiguration(url: groupURL)
        return try! ModelContainer(for: WorkoutSession.self, LoggedSet.self, SkipRecord.self, configurations: config)
    }()

    init() {
        PhoneSyncManager.shared.activate(container: container)
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
                .preferredColorScheme(.dark)
                .tint(Theme.lime)
        }
        .modelContainer(container)
    }
}
