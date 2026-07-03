import ActivityKit
import WidgetKit
import SwiftUI

private let lime  = Color(red: 200/255, green: 241/255, blue: 53/255)
private let bgCol = Color(red: 0.047, green: 0.047, blue: 0.043)
private let surf  = Color(red: 0.11, green: 0.11, blue: 0.10)
private let txt   = Color(red: 0.91, green: 0.89, blue: 0.85)
private let muted = Color(white: 0.45)

struct SessionLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SessionActivityAttributes.self) { context in
            LockScreenCard(state: context.state, day: context.attributes.day)
                .activityBackgroundTint(bgCol)
                .activitySystemActionForegroundColor(lime)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(context.attributes.day.uppercased())
                            .font(.system(size: 10, weight: .heavy)).foregroundStyle(lime)
                        Text(context.state.exerciseName)
                            .font(.system(size: 16, weight: .bold)).foregroundStyle(txt)
                            .lineLimit(1).minimumScaleFactor(0.75)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if let ends = context.state.restEndsAt, ends > .now {
                        VStack(alignment: .trailing, spacing: 2) {
                            Text("REST").font(.system(size: 9, weight: .bold)).foregroundStyle(muted)
                            Text(timerInterval: Date.now...ends, countsDown: true)
                                .font(.system(size: 24, weight: .heavy, design: .rounded))
                                .monospacedDigit().foregroundStyle(lime)
                                .frame(width: 70).multilineTextAlignment(.trailing)
                        }
                    } else {
                        VStack(alignment: .trailing, spacing: 2) {
                            Text("SET").font(.system(size: 9, weight: .bold)).foregroundStyle(muted)
                            Text("\(context.state.setNumber)/\(context.state.totalSets)")
                                .font(.system(size: 24, weight: .heavy, design: .rounded)).foregroundStyle(txt)
                        }
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Text("\(context.state.setsLogged) sets")
                            .font(.system(size: 11, weight: .semibold)).foregroundStyle(muted)
                        Spacer()
                        Text(String(format: "%.0f kg", context.state.totalVolumeKg))
                            .font(.system(size: 11, weight: .semibold)).foregroundStyle(muted)
                        Spacer()
                        Text(timerInterval: context.state.sessionStartedAt...Date.distantFuture, countsDown: false)
                            .font(.system(size: 11, weight: .semibold, design: .rounded))
                            .monospacedDigit().foregroundStyle(muted)
                            .frame(width: 50).multilineTextAlignment(.trailing)
                    }
                }
            } compactLeading: {
                Image(systemName: "dumbbell.fill").foregroundStyle(lime)
            } compactTrailing: {
                if let ends = context.state.restEndsAt, ends > .now {
                    Text(timerInterval: Date.now...ends, countsDown: true)
                        .font(.system(size: 13, weight: .bold, design: .rounded))
                        .monospacedDigit().foregroundStyle(lime).frame(width: 44)
                } else {
                    Text("\(context.state.setNumber)/\(context.state.totalSets)")
                        .font(.system(size: 13, weight: .bold, design: .rounded)).foregroundStyle(txt)
                }
            } minimal: {
                Image(systemName: "dumbbell.fill").foregroundStyle(lime)
            }
        }
    }
}

// MARK: - Lock screen card (the full-width banner when phone locks)

private struct LockScreenCard: View {
    let state: SessionActivityAttributes.ContentState
    let day: String

    private var isResting: Bool {
        guard let ends = state.restEndsAt else { return false }
        return ends > Date.now
    }

    var body: some View {
        VStack(spacing: 0) {
            // ── Header: day + elapsed ────────────────────────────────────
            HStack(alignment: .center) {
                Text("\(day.uppercased()) DAY")
                    .font(.system(size: 11, weight: .heavy)).tracking(1).foregroundStyle(muted)
                Spacer()
                HStack(spacing: 4) {
                    Image(systemName: "timer").font(.system(size: 10, weight: .bold)).foregroundStyle(muted)
                    Text(timerInterval: state.sessionStartedAt...Date.distantFuture, countsDown: false)
                        .font(.system(size: 11, weight: .bold, design: .rounded))
                        .monospacedDigit().foregroundStyle(muted)
                        .frame(width: 44).multilineTextAlignment(.trailing)
                }
            }
            .padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 14)

            // ── Main content: rest timer OR exercise ─────────────────────
            if isResting, let ends = state.restEndsAt {
                // REST — huge countdown + what's coming when rest ends
                VStack(spacing: 8) {
                    Text("REST")
                        .font(.system(size: 12, weight: .heavy)).tracking(3).foregroundStyle(muted)
                    Text(timerInterval: Date.now...ends, countsDown: true)
                        .font(.system(size: 64, weight: .heavy, design: .rounded))
                        .monospacedDigit().foregroundStyle(lime)
                        .frame(maxWidth: .infinity, alignment: .center)
                    // exerciseName = what you do when rest ends (correct for both set and exercise transitions)
                    HStack(spacing: 6) {
                        Text(state.isExerciseTransition ? "NEXT UP" : "NEXT SET")
                            .font(.system(size: 9, weight: .bold)).tracking(1.5).foregroundStyle(muted)
                        Text(state.exerciseName)
                            .font(.system(size: 13, weight: .semibold)).foregroundStyle(txt)
                            .lineLimit(1)
                    }
                }
                .padding(.bottom, 18)
            } else {
                // EXERCISE — name front and centre
                VStack(spacing: 10) {
                    Text(state.exerciseName)
                        .font(.system(size: 28, weight: .heavy))
                        .foregroundStyle(txt)
                        .multilineTextAlignment(.center)
                        .lineLimit(2).minimumScaleFactor(0.7)
                        .frame(maxWidth: .infinity, alignment: .center)
                    Text("SET \(state.setNumber) OF \(state.totalSets)")
                        .font(.system(size: 13, weight: .heavy)).tracking(1.5).foregroundStyle(lime)
                }
                .padding(.horizontal, 20).padding(.bottom, 18)
            }

            // ── Progress bar + stats ─────────────────────────────────────
            VStack(spacing: 10) {
                if state.totalExercises > 0 {
                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            RoundedRectangle(cornerRadius: 2).fill(Color.white.opacity(0.10))
                            let pct = min(1, Double(state.currentExerciseIndex) / Double(state.totalExercises))
                            RoundedRectangle(cornerRadius: 2).fill(lime)
                                .frame(width: max(4, geo.size.width * pct))
                        }
                    }
                    .frame(height: 4)
                }
                HStack {
                    statItem(label: "SETS", value: "\(state.setsLogged)")
                    Spacer()
                    statItem(label: "VOLUME", value: String(format: "%.0f kg", state.totalVolumeKg))
                    Spacer()
                    statItem(label: "EXERCISE", value: "\(min(state.currentExerciseIndex + 1, state.totalExercises))/\(state.totalExercises)")
                }
            }
            .padding(.horizontal, 20).padding(.bottom, 20)
        }
    }

    private func statItem(label: String, value: String) -> some View {
        VStack(spacing: 2) {
            Text(value)
                .font(.system(size: 15, weight: .heavy, design: .rounded)).foregroundStyle(txt)
            Text(label)
                .font(.system(size: 9, weight: .bold)).tracking(1.5).foregroundStyle(muted)
        }
    }
}
