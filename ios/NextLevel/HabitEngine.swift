import Foundation
import SwiftData

// MARK: - Streaks & earned identity (pure functions over session history)

enum HabitEngine {
    /// Consecutive scheduled training days (walking back from today) that have a logged session.
    /// Rest days never break a streak; today only counts if already trained.
    static func showUpStreak(sessions: [WorkoutSession], startDate: Date?) -> Int {
        guard let startDate else { return 0 }
        let cal = Calendar.current
        let trainedDays: Set<Date> = Set(sessions.map { cal.startOfDay(for: $0.date) })
        var streak = 0
        var cursor = cal.startOfDay(for: .now)

        // If today is a scheduled training day and not yet trained, start from yesterday.
        if Program.day(for: cursor) != "rest" && !trainedDays.contains(cursor) {
            cursor = cal.date(byAdding: .day, value: -1, to: cursor)!
        }
        while cursor >= cal.startOfDay(for: startDate) {
            let day = Program.day(for: cursor)
            if day == "rest" {
                cursor = cal.date(byAdding: .day, value: -1, to: cursor)!
                continue
            }
            if trainedDays.contains(cursor) {
                streak += 1
                cursor = cal.date(byAdding: .day, value: -1, to: cursor)!
            } else {
                break
            }
        }
        return streak
    }

    struct Title {
        let name: String
        let icon: String
        let threshold: Int
    }

    static let titles: [Title] = [
        Title(name: "Day One Done",      icon: "figure.stand",     threshold: 1),
        Title(name: "Building Momentum", icon: "wind",             threshold: 3),
        Title(name: "In The Habit",      icon: "repeat",           threshold: 10),
        Title(name: "The Long Game",     icon: "mountain.2.fill",  threshold: 20),
        Title(name: "Machine",           icon: "bolt.fill",        threshold: 30),
    ]

    static func currentTitle(sessionCount: Int) -> Title? {
        titles.last { sessionCount >= $0.threshold }
    }

    static func nextTitle(sessionCount: Int) -> Title? {
        titles.first { sessionCount < $0.threshold }
    }
}

// MARK: - Backup: the story survives the deployment mechanics

// Auto-writes a JSON snapshot of all sessions into Documents after every session.
// Documents is visible in the Files app (file sharing enabled), so the backup can be
// copied off-device. On a fresh install with an empty database, restore is automatic
// if a backup file is found. (HealthKit workouts are the second, OS-level survivor.)
enum BackupManager {
    struct SetDump: Codable { var ex: String; var w: Double; var r: Int; var p: Int; var t: Date }
    struct SessionDump: Codable {
        var id: UUID; var date: Date; var day: String; var dur: Int; var vol: Double
        var mood: String?; var journal: String?
        var sets: [SetDump]
    }

    // v2 envelope — includes programStartDate so the program cycle survives a reinstall.
    // Backward-compatible: restore falls back to the old bare [SessionDump] format.
    struct BackupFile: Codable {
        var version: Int = 2
        var programStartDate: Date?
        var sessions: [SessionDump]
    }

    static var url: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("nextlevel-backup.json")
    }

    // Keep the 3 most recent rolling backups so a bad write never kills the only copy.
    static func backup(_ sessions: [WorkoutSession]) {
        let file = BackupFile(
            programStartDate: AppState.programStartDate,
            sessions: sessions.map { s in
                SessionDump(id: s.id, date: s.date, day: s.day, dur: s.durationMinutes, vol: s.totalVolumeKg,
                            mood: s.mood, journal: s.journal,
                            sets: s.sets.map { SetDump(ex: $0.exerciseId, w: $0.weight, r: $0.reps, p: $0.pain, t: $0.timestamp) })
            })
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        guard let data = try? encoder.encode(file) else { return }

        let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        // Rotate: backup-2 → (drop), backup-1 → backup-2, current → backup-1, new → current
        let current = docs.appendingPathComponent("nextlevel-backup.json")
        let b1 = docs.appendingPathComponent("nextlevel-backup-1.json")
        let b2 = docs.appendingPathComponent("nextlevel-backup-2.json")
        try? FileManager.default.removeItem(at: b2)
        try? FileManager.default.moveItem(at: b1, to: b2)
        try? FileManager.default.copyItem(at: current, to: b1)
        try? data.write(to: current)
    }

    /// Restores into an empty store. Returns the number of sessions restored.
    @MainActor
    static func restoreIfEmpty(context: ModelContext) -> Int {
        let existing = (try? context.fetchCount(FetchDescriptor<WorkoutSession>())) ?? 0
        guard existing == 0, let data = try? Data(contentsOf: url) else { return 0 }
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601

        // Try v2 envelope first; fall back to bare array for old backups.
        let sessions: [SessionDump]
        if let file = try? decoder.decode(BackupFile.self, from: data) {
            sessions = file.sessions
            // Restore programStartDate only if not already set (onboarding not yet completed).
            if AppState.programStartDate == nil, let d = file.programStartDate {
                AppState.programStartDate = d
            }
        } else if let legacy = try? decoder.decode([SessionDump].self, from: data) {
            sessions = legacy
        } else {
            return 0
        }

        for d in sessions {
            let s = WorkoutSession(day: d.day, date: d.date)
            s.id = d.id
            s.durationMinutes = d.dur
            s.totalVolumeKg = d.vol
            s.mood = d.mood ?? ""
            s.journal = d.journal ?? ""
            s.healthKitSynced = true
            for sd in d.sets {
                let set = LoggedSet(exerciseId: sd.ex, weight: sd.w, reps: sd.r, pain: sd.p)
                set.timestamp = sd.t
                s.sets.append(set)
            }
            context.insert(s)
        }
        try? context.save()
        return sessions.count
    }
}
