import Foundation
import WatchConnectivity
import SwiftData

// Receives sets logged on the watch and writes them into the same SwiftData store.
// Also pushes program context (start date) to the watch so its day/week math matches.
final class PhoneSyncManager: NSObject, WCSessionDelegate {
    static let shared = PhoneSyncManager()
    var container: ModelContainer?

    func activate(container: ModelContainer) {
        self.container = container
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        session.delegate = self
        session.activate()
    }

    func pushContext() {
        guard WCSession.default.activationState == .activated else { return }
        var ctx: [String: Any] = [:]
        if let start = AppState.programStartDate { ctx["programStartDate"] = start }
        try? WCSession.default.updateApplicationContext(ctx)
    }

    // MARK: WCSessionDelegate

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        if state == .activated { pushContext() }
    }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any]) {
        guard userInfo["type"] as? String == "loggedSet",
              let exerciseId = userInfo["exerciseId"] as? String,
              let weight = userInfo["weight"] as? Double,
              let reps = userInfo["reps"] as? Int,
              let day = userInfo["day"] as? String,
              let container else { return }

        Task { @MainActor in
            let context = container.mainContext
            // Find today's open session for this day, or create one.
            let todayStart = Calendar.current.startOfDay(for: .now)
            let descriptor = FetchDescriptor<WorkoutSession>(
                predicate: #Predicate { $0.date >= todayStart },
                sortBy: [SortDescriptor(\.date, order: .reverse)]
            )
            let existing = (try? context.fetch(descriptor))?.first { $0.day == day }
            let session: WorkoutSession
            if let existing { session = existing } else {
                session = WorkoutSession(day: day)
                context.insert(session)
            }
            session.sets.append(LoggedSet(exerciseId: exerciseId, weight: weight, reps: reps))
            session.totalVolumeKg += weight * Double(reps)
            try? context.save()
        }
    }
}
