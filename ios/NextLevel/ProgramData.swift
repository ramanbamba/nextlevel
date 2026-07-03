import Foundation

// MARK: - Codable mirror of the web app's data layer (bundled program.json)

struct Progression: Codable, Hashable {
    let weeks: String
    let sets: Int
    let reps: String
    let tempo: String?
    let notes: String?
}

struct Exercise: Codable, Identifiable, Hashable {
    let id: String
    let name: String
    let category: String
    let equipment: String
    let gripNote: String?
    let setup: String
    let execution: String
    let cues: [String]
    let commonMistakes: [String]
    let ramanNote: String?
    let progression: [Progression]
}

struct CardioWeek: Codable, Hashable {
    let weeks: String
    let duration: Int
    let incline: String
    let speed: String
    let notes: String
}

struct CardioSession: Codable {
    let type: String
    let weeks: [CardioWeek]
    let coachNote: String
}

struct RehabItem: Codable, Identifiable {
    let id: String
    let name: String
    let sets: Int
    let reps: String
    let notes: String
}

struct Supplement: Codable, Hashable {
    let name: String
    let dose: String
    let timing: String
    let purpose: String
    let priority: String
    let note: String?
}

struct CoachingRule: Codable, Identifiable {
    let number: Int
    let title: String
    let rule: String
    var id: Int { number }
}

struct Stretch: Codable, Identifiable, Hashable {
    let id: String
    let name: String
    let phase: String            // dynamic | static
    let duration: String
    let position: String?
    let setup: String
    let execution: String
    let breathingCue: String?
    let coachNote: String?
}

struct PrePost: Codable { let pre: [String]; let post: [String] }

struct ProgramBundle: Codable {
    let pushExercises: [Exercise]
    let pullExercises: [Exercise]
    let legsExercises: [Exercise]
    let cardio: CardioSession
    let morningRehab: [RehabItem]
    let supplements: [Supplement]
    let coachingRules: [CoachingRule]
    let dynamicStretches: [Stretch]
    let staticStretches: [Stretch]
    let stretchSequences: [String: PrePost]
}

enum Program {
    static let bundle: ProgramBundle = {
        let url = Bundle.main.url(forResource: "program", withExtension: "json")!
        return try! JSONDecoder().decode(ProgramBundle.self, from: try! Data(contentsOf: url))
    }()

    static func exercises(for day: String) -> [Exercise] {
        switch day {
        case "push": return bundle.pushExercises
        case "pull": return bundle.pullExercises
        case "legs": return bundle.legsExercises
        default: return []
        }
    }

    static let allExercises: [Exercise] =
        bundle.pushExercises + bundle.pullExercises + bundle.legsExercises

    static let allStretches: [Stretch] = bundle.dynamicStretches + bundle.staticStretches

    static func stretches(for day: String, phase: String) -> [Stretch] {
        guard let seq = bundle.stretchSequences[day] else { return [] }
        let ids = phase == "pre" ? seq.pre : seq.post
        return ids.compactMap { id in allStretches.first { $0.id == id } }
    }

    // MARK: - Cycle math (mirrors lib/getProgramDay.ts — cycle-based, not weekday-based)

    static let cycleMap = ["push", "pull", "rest", "legs", "cardio", "rest", "rest"]

    static func day(for date: Date = .now) -> String {
        guard let start = AppState.programStartDate else { return "rest" }
        let cal = Calendar.current
        let days = cal.dateComponents([.day], from: cal.startOfDay(for: start), to: cal.startOfDay(for: date)).day ?? 0
        guard days >= 0 else { return "rest" }
        return cycleMap[days % 7]
    }

    static func currentWeek(for date: Date = .now) -> Int {
        guard let start = AppState.programStartDate else { return 1 }
        let cal = Calendar.current
        let days = cal.dateComponents([.day], from: cal.startOfDay(for: start), to: cal.startOfDay(for: date)).day ?? 0
        return min(max(days / 7 + 1, 1), 8)
    }

    static func phase(forWeek week: Int) -> Int {
        switch week { case ...2: return 1; case 3...4: return 2; case 5...6: return 3; default: return 4 }
    }

    static let phaseLabels = [1: "Reactivation", 2: "Volume", 3: "Strength", 4: "Peak"]

    static func progression(for ex: Exercise, week: Int) -> Progression {
        ex.progression.first { band in
            let parts = band.weeks.split(separator: "–").compactMap { Int($0) }
            return parts.count == 2 && week >= parts[0] && week <= parts[1]
        } ?? ex.progression[0]
    }
}
