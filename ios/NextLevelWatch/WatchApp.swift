import SwiftUI
import WatchConnectivity
import WatchKit

@main
struct NextLevelWatchApp: App {
    init() { WatchSync.shared.activate() }

    var body: some Scene {
        WindowGroup {
            WatchHomeView()
        }
    }
}

// Receives program context from the phone; sends logged sets back.
final class WatchSync: NSObject, WCSessionDelegate, ObservableObject {
    static let shared = WatchSync()
    @Published var startDate: Date? = UserDefaults.standard.object(forKey: "programStartDate") as? Date

    func activate() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        let ctx = session.receivedApplicationContext
        if let d = ctx["programStartDate"] as? Date { store(d) }
    }

    func session(_ session: WCSession, didReceiveApplicationContext ctx: [String: Any]) {
        if let d = ctx["programStartDate"] as? Date { store(d) }
    }

    private func store(_ d: Date) {
        DispatchQueue.main.async {
            UserDefaults.standard.set(d, forKey: "programStartDate")
            AppState.programStartDate = d
            self.startDate = d
        }
    }

    func sendSet(exerciseId: String, weight: Double, reps: Int, day: String) {
        WCSession.default.transferUserInfo([
            "type": "loggedSet", "exerciseId": exerciseId,
            "weight": weight, "reps": reps, "day": day,
        ])
    }
}
