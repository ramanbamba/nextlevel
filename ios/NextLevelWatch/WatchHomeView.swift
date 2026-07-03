import SwiftUI
import WatchKit

struct WatchHomeView: View {
    @ObservedObject private var sync = WatchSync.shared

    private var day: String { Program.day() }
    private var week: Int { Program.currentWeek() }

    var body: some View {
        NavigationStack {
            if sync.startDate == nil {
                VStack(spacing: 8) {
                    Image(systemName: "iphone.and.arrow.forward")
                        .font(.system(size: 28)).foregroundStyle(Theme.lime)
                    Text("Open Next Level on your iPhone once to sync.")
                        .font(.system(size: 13)).multilineTextAlignment(.center)
                        .foregroundStyle(.secondary)
                }
            } else if day == "rest" {
                VStack(spacing: 6) {
                    Text("REST").font(.system(size: 26, weight: .heavy)).foregroundStyle(Theme.muted)
                    Text("Recovery day. Walk, eat, sleep.").font(.system(size: 12)).foregroundStyle(.secondary)
                }
            } else if day == "cardio" {
                VStack(spacing: 6) {
                    Text("CARDIO").font(.system(size: 24, weight: .heavy)).foregroundStyle(Theme.green)
                    Text("Incline walk. Use the Workout app — it tracks HR natively.")
                        .font(.system(size: 12)).multilineTextAlignment(.center).foregroundStyle(.secondary)
                }
            } else {
                List {
                    Section {
                        ForEach(Program.exercises(for: day)) { ex in
                            NavigationLink(value: ex) {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(ex.name).font(.system(size: 14, weight: .semibold))
                                    let prog = Program.progression(for: ex, week: week)
                                    Text("\(prog.sets)×\(prog.reps)")
                                        .font(.system(size: 12, weight: .bold)).foregroundStyle(Theme.lime)
                                }
                            }
                        }
                    } header: {
                        Text("\(day.capitalized) · Week \(week)")
                            .font(.system(size: 12, weight: .bold)).foregroundStyle(Theme.lime)
                    }
                }
                .navigationDestination(for: Exercise.self) { WatchLogView(exercise: $0, day: day, week: week) }
            }
        }
    }
}

struct WatchLogView: View {
    let exercise: Exercise
    let day: String
    let week: Int

    @State private var weight: Double = 10
    @State private var reps: Int = 10
    @State private var setsLogged = 0
    @State private var flash = false

    var body: some View {
        let prog = Program.progression(for: exercise, week: week)

        ScrollView {
            VStack(spacing: 10) {
                Text("SET \(min(setsLogged + 1, prog.sets)) OF \(prog.sets)")
                    .font(.system(size: 12, weight: .heavy)).tracking(1)
                    .foregroundStyle(setsLogged >= prog.sets ? Theme.green : Theme.lime)

                row(label: "kg", value: weight.formatted(),
                    minus: { weight = max(0, weight - 2.5) }, plus: { weight += 2.5 })
                row(label: "reps", value: "\(reps)",
                    minus: { reps = max(0, reps - 1) }, plus: { reps += 1 })

                Button {
                    WatchSync.shared.sendSet(exerciseId: exercise.id, weight: weight, reps: reps, day: day)
                    setsLogged += 1
                    flash = true
                    WKInterfaceDevice.current().play(.success)
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { flash = false }
                } label: {
                    Label(flash ? "Logged" : "Log Set", systemImage: flash ? "checkmark" : "plus")
                        .font(.system(size: 15, weight: .bold))
                        .frame(maxWidth: .infinity, minHeight: 40)
                }
                .tint(flash ? Theme.green : Theme.lime)
                .buttonStyle(.borderedProminent)
                .foregroundStyle(.black)

                if let grip = exercise.gripNote {
                    Text(grip).font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(Theme.orange).multilineTextAlignment(.center)
                }
            }
        }
        .navigationTitle(exercise.name)
    }

    private func row(label: String, value: String, minus: @escaping () -> Void, plus: @escaping () -> Void) -> some View {
        HStack {
            Button(action: { minus(); WKInterfaceDevice.current().play(.click) }) {
                Image(systemName: "minus").frame(width: 32, height: 32)
            }.buttonStyle(.bordered).clipShape(Circle())
            Spacer()
            VStack(spacing: 0) {
                Text(value).font(.system(size: 22, weight: .heavy)).monospacedDigit()
                    .contentTransition(.numericText())
                Text(label).font(.system(size: 9, weight: .bold)).foregroundStyle(.secondary)
            }
            Spacer()
            Button(action: { plus(); WKInterfaceDevice.current().play(.click) }) {
                Image(systemName: "plus").frame(width: 32, height: 32)
            }.buttonStyle(.bordered).clipShape(Circle())
        }
    }
}
