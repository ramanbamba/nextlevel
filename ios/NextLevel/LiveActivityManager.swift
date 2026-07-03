import Foundation
import ActivityKit

@MainActor
final class LiveActivityManager {
    static let shared = LiveActivityManager()
    private var activity: Activity<SessionActivityAttributes>?

    func start(day: String, exerciseName: String, totalSets: Int,
               startedAt: Date, totalExercises: Int) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        end()
        let state = SessionActivityAttributes.ContentState(
            exerciseName: exerciseName, setNumber: 1, totalSets: totalSets,
            setsLogged: 0, restEndsAt: nil,
            sessionStartedAt: startedAt, totalVolumeKg: 0,
            nextExerciseName: nil, totalExercises: totalExercises,
            currentExerciseIndex: 0, isExerciseTransition: false)
        activity = try? Activity.request(
            attributes: SessionActivityAttributes(day: day),
            content: .init(state: state, staleDate: nil))
    }

    func update(exerciseName: String, setNumber: Int, totalSets: Int,
                setsLogged: Int, restEndsAt: Date?,
                startedAt: Date, volumeKg: Double,
                nextExerciseName: String?, totalExercises: Int,
                exerciseIndex: Int, isExerciseTransition: Bool) {
        guard let activity else { return }
        let state = SessionActivityAttributes.ContentState(
            exerciseName: exerciseName, setNumber: setNumber, totalSets: totalSets,
            setsLogged: setsLogged, restEndsAt: restEndsAt,
            sessionStartedAt: startedAt, totalVolumeKg: volumeKg,
            nextExerciseName: nextExerciseName, totalExercises: totalExercises,
            currentExerciseIndex: exerciseIndex, isExerciseTransition: isExerciseTransition)
        Task { await activity.update(.init(state: state, staleDate: nil)) }
    }

    func end() {
        guard let activity else { return }
        let final = activity.content.state
        Task { await activity.end(.init(state: final, staleDate: nil), dismissalPolicy: .immediate) }
        self.activity = nil
    }
}
