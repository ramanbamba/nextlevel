import Foundation
import WidgetKit

// Widget reads this snapshot via the App Group. The app publishes after every
// meaningful change. Optional fields use defaults so older persisted snapshots decode.
struct WidgetSnapshot: Codable {
    var todayDay: String
    var week: Int
    var phase: Int
    var phaseLabel: String
    var setsLoggedToday: Int
    var sessionDoneToday: Bool
    var streakWeeks: Int          // formerly always 0 — now populated by showUpStreak
    // v2
    var sessionsThisWeek: Int? = 0
    var rehabDoneToday: Bool? = false
    var volumeThisWeekKg: Int? = 0
    // v3: health telemetry
    var steps: Int? = 0
    var activeKcal: Int? = 0
    var healthAsOf: Date? = nil
    // v4: habit loop + HRV readiness
    var streak: Int? = 0           // session streak (not weekly — actual consecutive training sessions)
    var identityTitle: String? = nil
    var hrv: Double? = nil         // ms — nil if no Apple Watch / no data
    var readiness: String? = nil   // "go" | "moderate" | "recover" | nil
    var weightKg: Double? = nil
    var weight7dAvgKg: Double? = nil
    var lastPR: String? = nil      // name of last exercise a PR was set on (shown for 24h)
    var lastPRDate: Date? = nil
}

enum SharedStore {
    static let key = "widgetSnapshot"

    static func write(_ snapshot: WidgetSnapshot) {
        if let data = try? JSONEncoder().encode(snapshot) {
            AppState.defaults.set(data, forKey: key)
        }
        WidgetCenter.shared.reloadAllTimelines()
    }

    static func read() -> WidgetSnapshot? {
        guard let data = UserDefaults(suiteName: "group.com.ramanbamba.nextlevel")?.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
    }
}

// MARK: - Re-sign countdown

extension AppState {
    // Stored once on first launch, reset when user taps "I just re-signed".
    static var signedDate: Date {
        get {
            (defaults.object(forKey: "signedDate") as? Date) ?? {
                let d = Date()
                defaults.set(d, forKey: "signedDate")
                return d
            }()
        }
        set { defaults.set(newValue, forKey: "signedDate") }
    }

    static var daysUntilExpiry: Int {
        let elapsed = Int(Date().timeIntervalSince(signedDate) / 86400)
        return max(0, 7 - elapsed)
    }
}
