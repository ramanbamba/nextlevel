import Foundation
import SwiftData

// MARK: - SwiftData models (survive weekly re-signs as long as the app isn't deleted)

@Model
final class WorkoutSession {
    var id: UUID
    var date: Date
    var day: String              // push | pull | legs | cardio
    var durationMinutes: Int
    var totalVolumeKg: Double
    var healthKitSynced: Bool
    var mood: String = ""        // fire | good | meh | rough
    var journal: String = ""     // one line: how it felt
    @Relationship(deleteRule: .cascade) var sets: [LoggedSet]

    init(day: String, date: Date = .now) {
        self.id = UUID()
        self.date = date
        self.day = day
        self.durationMinutes = 0
        self.totalVolumeKg = 0
        self.healthKitSynced = false
        self.sets = []
    }
}

@Model
final class LoggedSet {
    var exerciseId: String
    var weight: Double
    var reps: Int
    var pain: Int                // 0–10, ceiling 3
    var timestamp: Date

    init(exerciseId: String, weight: Double, reps: Int, pain: Int = 0) {
        self.exerciseId = exerciseId
        self.weight = weight
        self.reps = reps
        self.pain = pain
        self.timestamp = .now
    }
}

@Model
final class SkipRecord {
    var date: Date
    var day: String
    var reason: String

    init(day: String, reason: String) {
        self.date = .now
        self.day = day
        self.reason = reason
    }
}

// Program state lives in App Group UserDefaults so the widget can read it too.
struct AppState {
    // Falls back to .standard on targets without the App Group entitlement (e.g. watch).
    static let defaults = UserDefaults(suiteName: "group.com.ramanbamba.nextlevel") ?? .standard

    static var programStartDate: Date? {
        get { defaults.object(forKey: "programStartDate") as? Date }
        set { defaults.set(newValue, forKey: "programStartDate") }
    }
    static var whyAnchor: String {
        get { defaults.string(forKey: "whyAnchor") ?? "" }
        set { defaults.set(newValue, forKey: "whyAnchor") }
    }
}
