import Foundation
import ActivityKit

struct SessionActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var exerciseName: String        // what you're on / moving to
        var setNumber: Int
        var totalSets: Int
        var setsLogged: Int
        var restEndsAt: Date?
        var sessionStartedAt: Date
        var totalVolumeKg: Double
        var nextExerciseName: String?   // exercise after the next (preview only)
        var totalExercises: Int
        var currentExerciseIndex: Int   // 0-based
        var isExerciseTransition: Bool  // true = rest is between exercises, not sets
    }
    var day: String
}
