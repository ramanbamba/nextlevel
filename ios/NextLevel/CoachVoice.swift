import Foundation

// All human-facing coaching copy lives here as pure functions.
// Every call site (notifications, session screen, finale, today view) draws from the same voice.
// the athlete's constraints and context are baked in — this is never generic fitness copy.

enum CoachVoice {

    // MARK: - Pre-session line (shown on the Train tab before "Start Session")

    static func preSession(day: String, week: Int) -> String {
        let phase = Program.phase(forWeek: week)
        switch (day, phase) {

        case ("push", 1):
            return ["Neutral grip on everything. The wrist dictates today — not your ego.",
                    "Start lighter than you think. 3-1-1-0 tempo. The negative is where the chest actually grows.",
                    "Incline first, always. Find the groove before you chase the weight."][week % 3]
        case ("push", 2):
            return ["Four sets now. Add 2.5kg to what felt solid last week. That's progression — not a guess.",
                    "Volume phase. You've built the pattern. Now stress it.",
                    "Rest periods matter here. Don't cut them short to look busy."][week % 3]
        case ("push", 3):
            return ["Strength phase. 6–8 reps max. If you can do twelve, it's too light.",
                    "Heavier. Fewer reps. Full range on every rep — no half-reps.",
                    "2-0-1-0 tempo today. Drive concentrically. Squeeze at peak."][week % 3]
        case ("push", _):
            return ["Peak push. Five sets on incline. Leave one rep in the tank.",
                    "Week \(week). This is what the earlier months were building toward.",
                    "Final push chapter. Make the negatives count — they earned you this weight."][week % 3]

        case ("pull", 1):
            return ["Straps on before you touch the bar. Grip is a hook — the lats do the pulling.",
                    "Lat pulldown: drive your elbows down and back, not the bar to your chest.",
                    "Face pulls are non-negotiable. Rear delts protect every pressing session you do."][week % 3]
        case ("pull", 2):
            return ["Four sets. Add load where Week 1 felt controlled. Slow the negative.",
                    "Peak contraction at every row. One second at the top — feel the lat.",
                    "Volume means more total work, same strictness. Don't trade form for load."][week % 3]
        case ("pull", 3):
            return ["Heavier rows today. Pause 2 seconds at peak contraction on every rep.",
                    "Strength phase: fewer reps, heavier load, full retraction at the top.",
                    "Your lats should be the last thing firing — not your biceps, not momentum."][week % 3]
        case ("pull", _):
            return ["Peak pull day. Best lat session of the program. Leave nothing.",
                    "Straps, heavy weight, controlled negative. That's the whole formula.",
                    "Week \(week) pull. You know how this goes — do it better than last week."][week % 3]

        case ("legs", 1):
            return ["Leg curl: 3–4 second eccentric, every rep. This is the hamstring rehab — tempo is not optional.",
                    "Goblet squat — sit down between the knees, not forward. Depth before load.",
                    "If you feel anything at the outer knee on RDLs, stop there. Leg curls only."][week % 3]
        case ("legs", 2):
            return ["Eccentric is still medicine on leg curl. Don't drop it now that the weight's going up.",
                    "More sets today. Same quality. The tendon is remodelling — respect the process.",
                    "Leg press: lower back glued to the pad on every rep. No exception."][week % 3]
        case ("legs", 3):
            return ["RDL can go heavier if the knee is genuinely pain-free. Check in honestly.",
                    "Strength phase legs: pause at the bottom of every goblet squat. 2 seconds.",
                    "The slow negative on leg curl is doing work you can't see yet. Keep it."][week % 3]
        case ("legs", _):
            return ["Peak legs. Goblet squat with 2-second pause at depth. Make them count.",
                    "Week \(week) legs. The hamstring has come a long way. Honour that with good tempo.",
                    "Final leg chapter. Everything built to this. Eccentric still matters."][week % 3]

        case ("cardio", _):
            return ["Incline walk. 8–10%. Short strides — the tendon doesn't care about your pace, only your stride length.",
                    "This burns nearly as many calories as jogging at these inclines. Zero joint stress. Trust it.",
                    "Hands off the rails. Let the incline load the glutes and calves properly."][week % 3]

        default:
            return "Recovery is the program today."
        }
    }

    // MARK: - Session finale line (shown after volume counter on the payoff screen)

    static func finale(day: String, week: Int, mood: String, volume: Double) -> String {
        switch (day, mood) {
        case ("push", "fire"):
            return "That's a push day. Every neutral-grip rep is building something the injury can't take away."
        case ("push", "rough"):
            return "Rough session still counts. The reps happened. The chest adapted. Come back Thursday."
        case ("push", _):
            return "Push day banked. Week \(week) incline target hit. The shoulder is earning its range back."

        case ("pull", "fire"):
            return "Straps on, ego off, lats loaded. That's what pull day is supposed to feel like."
        case ("pull", "rough"):
            return "Still showed up. That's the whole job sometimes. Recovery starts now."
        case ("pull", _):
            return "Back is done. Face pulls protect the shoulder — never skip those again."

        case ("legs", "fire"):
            return "The 4-second eccentric is medicine, not just training. Your hamstring got a treatment today."
        case ("legs", "rough"):
            return "Legs are hard even on good days. You stayed with it. Tendons are remodelling right now."
        case ("legs", _):
            return "Biceps femoris is being rebuilt one eccentric at a time. You're doing the work."

        case ("cardio", _):
            return "Incline walk done. Same calories as a jog at those gradients, zero impact on the insertion."

        default:
            return "Done. The body adapts while you rest. Show up again."
        }
    }

    // MARK: - Rest day coach note (shown on Today tab when day == "rest")

    static func restDayNote(sessionsThisWeek: Int, trainingDaysThisWeek: Int, nextDay: String) -> String {
        let pct = trainingDaysThisWeek > 0 ? Int(Double(sessionsThisWeek) / Double(trainingDaysThisWeek) * 100) : 0
        if sessionsThisWeek == 0 {
            return "First rest day of the week. Rehab, protein, 8 hours tonight. Recovery is not passive — it's work."
        }
        if sessionsThisWeek >= trainingDaysThisWeek {
            return "Full training week done. Your muscle fibres are repairing right now. Don't interrupt them."
        }
        let nextLabel = nextDay == "push" ? "Push Day" : nextDay == "pull" ? "Pull Day" :
                        nextDay == "legs" ? "Legs Day" : nextDay == "cardio" ? "Cardio" : "Rest"
        return "\(sessionsThisWeek) of \(trainingDaysThisWeek) training days done this week. \(nextLabel) comes next. Rest well — you'll need the energy."
    }

    // MARK: - Notification copy

    struct NotifCopy { let title: String; let body: String }

    static func collagen(day: String, week: Int) -> NotifCopy {
        let phase = Program.phase(forWeek: week)
        let bodies: [String]
        switch phase {
        case 1: bodies = ["Collagen + Vit C. 45 min before you train — timing is the mechanism, not the habit.",
                          "Collagen now. Week \(week), tendons are waking up after months off. Give them the building blocks."]
        case 2: bodies = ["Collagen. Volume goes up today — more load means the distal insertion needs pre-loading.",
                          "Collagen + Vit C. Pre-workout window. The vitamin C isn't optional — it drives synthesis."]
        case 3: bodies = ["Collagen. Strength phase means heavier loads through the wrist and knee. Non-negotiable.",
                          "Collagen now. 45 min. Heavier session today — the tendons earn their support."]
        default: bodies = ["Collagen. Final phase. Every detail is earning the peak.",
                           "Collagen + Vit C. Week \(week). You're in the last sprint — don't drop this now."]
        }
        return NotifCopy(title: "Collagen + Vit C", body: bodies[week % 2])
    }

    static func trainPrompt(day: String, week: Int) -> NotifCopy {
        let phase = Program.phase(forWeek: week)
        let body: String
        switch (day, phase) {
        case ("push", 1): body = "Push day, Week \(week). Neutral grip. Start lighter than last time you trained — find the feel before you find the weight."
        case ("push", 2): body = "Push day. Four sets this week. Add 2.5kg where last week felt controlled."
        case ("push", 3): body = "Push day, strength phase. Heavier, fewer reps. Own every eccentric."
        case ("push", _): body = "Push day. Week \(week). Five sets on incline. Leave one rep in the tank — that's the protocol."

        case ("pull", 1): body = "Pull day. Straps on before you touch anything. Your grip is a hook, nothing more."
        case ("pull", 2): body = "Pull day. Four sets. Pause at peak contraction on every row."
        case ("pull", 3): body = "Pull day. Go heavier. Elbows drive — not hands."
        case ("pull", _): body = "Pull day, final phase. Best back session of the program. No excuses."

        case ("legs", 1): body = "Legs day. Seated leg curl — 3 to 4 second negative. That tempo is the hamstring rehab, not just the exercise."
        case ("legs", 2): body = "Legs day. Eccentric still matters on leg curl, even as the weight goes up."
        case ("legs", 3): body = "Legs day. RDL heavier only if the outer knee is genuinely clear. Check in before you load."
        case ("legs", _): body = "Legs day. Peak phase. Goblet squat with 2-second pause. Make every rep count."

        case ("cardio", _): body = "Incline walk. 8–10%, short strides, hands off the rails. Same fat burn as jogging, no tendon stress."
        default: body = "Session loaded in Next Level. Warmup first."
        }
        return NotifCopy(title: "Time to train, the athlete", body: body)
    }

    static func weekMilestone(completingWeek: Int) -> NotifCopy {
        switch completingWeek {
        case 2:
            return NotifCopy(
                title: "Week 2 done.",
                body: "Two weeks consistent. Phase 2 starts — volume goes up. Your body has been waiting for this signal.")
        case 4:
            return NotifCopy(
                title: "Halfway.",
                body: "Week 4 done. Four weeks, zero excuses. Phase 3 is strength — the loads go up significantly. You're ready.")
        case 6:
            return NotifCopy(
                title: "Six weeks in.",
                body: "Week 6 complete. Final phase starts. Weeks 7 and 8 are what everything before was building toward.")
        case 8:
            return NotifCopy(
                title: "Program complete.",
                body: "Eight weeks. You followed the protocol. Book the Dr. Naveen appointment — you said you would at Week 8.")
        default:
            return NotifCopy(
                title: "Week \(completingWeek) done.",
                body: "Another week banked. Consistency is the whole programme. Week \(completingWeek + 1) loads automatically.")
        }
    }

    static func sundayPrep(nextDay: String, nextWeek: Int) -> NotifCopy {
        let dayLabel = nextDay == "push" ? "Push Day" : nextDay == "pull" ? "Pull Day" :
                       nextDay == "legs" ? "Legs Day" : nextDay == "cardio" ? "Cardio" : "Rest"
        let phase = Program.phase(forWeek: nextWeek)
        let phaseNote = ["", "Reactivation phase.", "Volume phase — sets go up.", "Strength phase — load goes up.", "Peak phase."][min(phase, 4)]
        return NotifCopy(
            title: "Tomorrow: \(dayLabel)",
            body: "Week \(nextWeek). \(phaseNote) Collagen at 3pm. Session at 4. Morning rehab first thing.")
    }

    static func recoveryDay(daysSinceLastSession: Int) -> NotifCopy {
        let bodies = [
            "Rest day. Muscle fibres repairing, tendons remodelling. Protein, water, eight hours tonight.",
            "Recovery is the programme today. Rehab, eat, sleep. That's the whole job.",
            "Rest day. The adaptation happens here, not in the gym. Let it.",
            "Your body is doing the work right now — without you touching a weight. Trust the rest."
        ]
        if daysSinceLastSession > 2 {
            return NotifCopy(
                title: "Rest day",
                body: "Morning rehab and today's supplements. Get back on track tomorrow.")
        }
        return NotifCopy(title: "Rest day", body: bodies[daysSinceLastSession % bodies.count])
    }
}
