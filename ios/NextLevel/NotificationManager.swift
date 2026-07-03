import Foundation
import UserNotifications

// the athlete trains at 4–5pm, Bangalore. Supplements are tuned around that window.
// Notifications are rescheduled on every app launch (TodayView.task) and on app background.
// Training-day notifications are non-repeating, scheduled 7 days ahead so copy can be week-aware.
// Milestone notifications (end of each phase) are injected when they fall in the 7-day window.
enum NotificationManager {

    static func scheduleAll() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            guard granted else { return }
            let center = UNUserNotificationCenter.current()
            scheduleWindowedNotifications(center: center)
            scheduleDailyRepeating(center: center)
        }
    }

    // MARK: - Windowed (7-day look-ahead, non-repeating, week-aware)
    // Covers: training-day reminders, rehab, rest-day recovery, milestones, Sunday prep.

    static func scheduleWindowedNotifications(center: UNUserNotificationCenter? = nil) {
        let c = center ?? UNUserNotificationCenter.current()
        let cal = Calendar.current
        guard let startDate = AppState.programStartDate else { return }
        let programStart = cal.startOfDay(for: startDate)

        // Remove all previous windowed IDs before re-scheduling
        var allIds: [String] = []
        for i in 0..<7 {
            allIds += ["collagen-\(i)", "train-\(i)", "whey-\(i)",
                       "rehab-w-\(i)", "recovery-\(i)", "milestone-\(i)", "sundayprep-\(i)"]
        }
        c.removePendingNotificationRequests(withIdentifiers: allIds)

        for offset in 0..<7 {
            guard let date = cal.date(byAdding: .day, value: offset, to: .now) else { continue }
            let dayStart = cal.startOfDay(for: date)
            let base = cal.dateComponents([.year, .month, .day], from: dayStart)
            let day = Program.day(for: date)
            let week = Program.currentWeek(for: date)
            let isTraining = ["push", "pull", "legs", "cardio"].contains(day)

            // ── Training-day reminders ────────────────────────────────
            if isTraining {
                let collagen = CoachVoice.collagen(day: day, week: week)
                schedule(c, id: "collagen-\(offset)", base: base, hour: 15, min: 0,
                         title: collagen.title, body: collagen.body)

                let train = CoachVoice.trainPrompt(day: day, week: week)
                schedule(c, id: "train-\(offset)", base: base, hour: 16, min: 0,
                         title: train.title, body: train.body)

                schedule(c, id: "whey-\(offset)", base: base, hour: 17, min: 45,
                         title: "Whey",
                         body: "Post-workout window. Take it now — muscle protein synthesis peaks in the next 30 minutes.")

                // Morning rehab — training day variant
                schedule(c, id: "rehab-w-\(offset)", base: base, hour: 8, min: 0,
                         title: "Morning rehab",
                         body: "4 minutes before breakfast. Wrist + leg. Skipping this compounds — not in a good way.")

                // Pre-hydration (silent)
                scheduleSound(c, id: "water-pre-\(offset)", base: base, hour: 15, min: 30,
                              title: "Pre-workout hydration",
                              body: "Top up before you leave. Don't walk into the gym dehydrated.", sound: false)

            } else {
                // ── Rest day ──────────────────────────────────────────

                // Morning rehab — rest day variant (softer)
                schedule(c, id: "rehab-w-\(offset)", base: base, hour: 8, min: 0,
                         title: "Morning rehab",
                         body: "Rest day. Isometric hamstring holds and wrist mobility still matter — the tendon is remodelling.")

                // Midday recovery note
                let daysAgo = daysSinceLastTraining(for: date, programStart: programStart)
                let recovery = CoachVoice.recoveryDay(daysSinceLastSession: daysAgo)
                schedule(c, id: "recovery-\(offset)", base: base, hour: 12, min: 0,
                         title: recovery.title, body: recovery.body)

                // Sunday prep: if tomorrow is a training day, send an 8pm heads-up
                if let tomorrow = cal.date(byAdding: .day, value: 1, to: date) {
                    let tomorrowDay = Program.day(for: tomorrow)
                    let tomorrowWeek = Program.currentWeek(for: tomorrow)
                    if ["push", "pull", "legs", "cardio"].contains(tomorrowDay) {
                        let prep = CoachVoice.sundayPrep(nextDay: tomorrowDay, nextWeek: tomorrowWeek)
                        schedule(c, id: "sundayprep-\(offset)", base: base, hour: 20, min: 0,
                                 title: prep.title, body: prep.body)
                    }
                }
            }

            // ── Phase milestones ──────────────────────────────────────
            // Fire at 8pm on the last day of weeks 2, 4, 6, 8 (days 13, 27, 41, 55 from program start).
            let daysIn = cal.dateComponents([.day], from: programStart, to: dayStart).day ?? -1
            let phaseBoundaries: Set<Int> = [13, 27, 41, 55]
            if phaseBoundaries.contains(daysIn) {
                let completingWeek = (daysIn + 1) / 7
                let milestone = CoachVoice.weekMilestone(completingWeek: completingWeek)
                schedule(c, id: "milestone-\(offset)", base: base, hour: 20, min: 0,
                         title: milestone.title, body: milestone.body)
            }
        }
    }

    // MARK: - Daily repeating (supplement timing, consistent every day)

    private static func scheduleDailyRepeating(center: UNUserNotificationCenter) {
        let reminders: [(id: String, hour: Int, min: Int, title: String, body: String)] = [
            ("creatine",  8,  5,  "Creatine",
             "5g now. Consistency is the only mechanism — same time, every day, forever."),
            ("fishoil",  12, 30,  "Multi + Fish Oil",
             "With lunch. Omega-3 is anti-inflammatory — your tendons are building themselves out of what you eat."),
            ("magnesium", 21,  0,  "Magnesium",
             "300–400mg before bed. Muscle recovery, sleep depth, nerve function. Don't skip this one."),
            ("water-morning",  9,  0,  "Water",
             "Half a litre now. Before coffee, before anything. Start hydrated."),
            ("water-evening",  20, 0,  "Water",
             "Evening water. Recovery needs it more than you think."),
        ]

        center.removePendingNotificationRequests(withIdentifiers: reminders.map(\.id))

        for r in reminders {
            let content = UNMutableNotificationContent()
            content.title = r.title
            content.body = r.body
            content.sound = r.id.hasPrefix("water") ? .none : .default
            var comps = DateComponents()
            comps.hour = r.hour; comps.minute = r.min
            center.add(UNNotificationRequest(
                identifier: r.id,
                content: content,
                trigger: UNCalendarNotificationTrigger(dateMatching: comps, repeats: true)))
        }
    }

    // MARK: - Helpers

    private static func schedule(_ c: UNUserNotificationCenter,
                                  id: String, base: DateComponents,
                                  hour: Int, min: Int,
                                  title: String, body: String) {
        scheduleSound(c, id: id, base: base, hour: hour, min: min, title: title, body: body, sound: true)
    }

    private static func scheduleSound(_ c: UNUserNotificationCenter,
                                       id: String, base: DateComponents,
                                       hour: Int, min: Int,
                                       title: String, body: String,
                                       sound: Bool) {
        var comps = base
        comps.hour = hour; comps.minute = min
        let cal = Calendar.current
        guard let fireDate = cal.date(from: comps), fireDate > .now else { return }

        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = sound ? .default : .none

        c.add(UNNotificationRequest(
            identifier: id, content: content,
            trigger: UNCalendarNotificationTrigger(
                dateMatching: cal.dateComponents([.year, .month, .day, .hour, .minute], from: fireDate),
                repeats: false)))
    }

    /// How many days since the last scheduled training day that has a logged session.
    /// Used to calibrate the recovery notification tone.
    private static func daysSinceLastTraining(for date: Date, programStart: Date) -> Int {
        let cal = Calendar.current
        var cursor = cal.date(byAdding: .day, value: -1, to: cal.startOfDay(for: date))!
        for _ in 0..<14 {
            if cursor < programStart { break }
            let d = Program.day(for: cursor)
            if ["push", "pull", "legs", "cardio"].contains(d) {
                let diff = cal.dateComponents([.day], from: cursor, to: cal.startOfDay(for: date)).day ?? 0
                return diff
            }
            cursor = cal.date(byAdding: .day, value: -1, to: cursor)!
        }
        return 1
    }
}
