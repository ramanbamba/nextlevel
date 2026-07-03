import SwiftUI

struct ProgramListView: View {
    @State private var selectedDay: String = {
        let d = Program.day()
        return ["push", "pull", "legs", "cardio"].contains(d) ? d : "push"
    }()
    @State private var selectedWeek = Program.currentWeek()

    private let days = ["push", "pull", "legs", "cardio"]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    // Week selector
                    ScrollViewReader { proxy in
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(1...8, id: \.self) { w in
                                    Button { selectedWeek = w } label: {
                                        VStack(spacing: 2) {
                                            Text("W\(w)").font(.body(14, weight: .bold))
                                            if w == Program.currentWeek() {
                                                Text("now").font(.body(9, weight: .bold))
                                            }
                                        }
                                        .frame(width: 52, height: 48)
                                        .background(selectedWeek == w ? Theme.lime : Theme.surface)
                                        .foregroundStyle(selectedWeek == w ? Theme.bg : Theme.text)
                                        .clipShape(RoundedRectangle(cornerRadius: 14))
                                    }
                                    .id(w)
                                }
                            }
                            .padding(.horizontal, 2)
                        }
                        .onAppear {
                            proxy.scrollTo(Program.currentWeek(), anchor: .center)
                        }
                    }

                    Text("Phase \(Program.phase(forWeek: selectedWeek)) — \(Program.phaseLabels[Program.phase(forWeek: selectedWeek)] ?? "")")
                        .font(.body(13, weight: .semibold)).foregroundStyle(Theme.muted)

                    // Day tabs
                    HStack(spacing: 8) {
                        ForEach(days, id: \.self) { d in
                            Button { selectedDay = d } label: {
                                Text(d.capitalized)
                                    .font(.body(14, weight: .semibold))
                                    .frame(maxWidth: .infinity, minHeight: 44)
                                    .background(selectedDay == d ? Theme.lime : Theme.surface)
                                    .foregroundStyle(selectedDay == d ? Theme.bg : Theme.muted)
                                    .clipShape(RoundedRectangle(cornerRadius: 12))
                            }
                        }
                    }

                    if selectedDay == "cardio" {
                        ForEach(Program.bundle.cardio.weeks, id: \.self) { w in
                            let parts = w.weeks.split(separator: "–").compactMap { Int($0) }
                            let isCurrent = parts.count == 2 && selectedWeek >= parts[0] && selectedWeek <= parts[1]
                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    Text("Weeks \(w.weeks)")
                                        .font(.body(12, weight: .bold))
                                        .foregroundStyle(isCurrent ? Theme.lime : Theme.muted)
                                    Spacer()
                                    if isCurrent {
                                        Text("NOW")
                                            .font(.body(9, weight: .heavy)).tracking(1.5)
                                            .foregroundStyle(Theme.bg)
                                            .padding(.horizontal, 8).padding(.vertical, 3)
                                            .background(Theme.lime)
                                            .clipShape(Capsule())
                                    }
                                }
                                Text("\(w.duration) min · \(w.incline) incline · \(w.speed)")
                                    .font(.body(15, weight: .semibold))
                                    .foregroundStyle(isCurrent ? Theme.text : Theme.muted)
                                Text(w.notes)
                                    .font(.body(13))
                                    .foregroundStyle(Theme.muted)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(14)
                            .background(isCurrent ? Theme.lime.opacity(0.07) : Theme.surface)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(
                                isCurrent ? Theme.lime.opacity(0.3) : Theme.border, lineWidth: isCurrent ? 1.5 : 1))
                        }
                    } else {
                        ForEach(Program.exercises(for: selectedDay)) { ex in
                            NavigationLink(value: ex) {
                                let prog = Program.progression(for: ex, week: selectedWeek)
                                HStack {
                                    Text(ex.name)
                                        .font(.body(15, weight: .semibold)).foregroundStyle(Theme.text)
                                    Spacer()
                                    Text("\(prog.sets)×\(prog.reps)")
                                        .font(.system(size: 16, weight: .heavy, design: .rounded))
                                        .foregroundStyle(Theme.lime)
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .card()
                            }
                        }
                    }
                }
                .padding(16)
            }
            .background(Theme.bg)
            .navigationTitle("Programme")
            .toolbarTitleDisplayMode(.inline)
            .navigationDestination(for: Exercise.self) { ExerciseDetailView(exercise: $0) }
        }
    }
}

struct ExerciseDetailView: View {
    let exercise: Exercise

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                ExerciseMotionView(exerciseId: exercise.id)
                    .frame(maxWidth: .infinity)
                if let grip = exercise.gripNote {
                    Label(grip, systemImage: "exclamationmark.triangle.fill")
                        .font(.body(13, weight: .bold)).foregroundStyle(Theme.orange)
                        .frame(maxWidth: .infinity, alignment: .leading).card()
                }
                section("Setup", exercise.setup)
                section("Execution", exercise.execution)
                list("Cues", exercise.cues, color: Theme.lime, prefix: "•")
                list("Common mistakes", exercise.commonMistakes, color: Theme.orange, prefix: "✕")
                if let note = exercise.ramanNote {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("COACH'S NOTE").font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.lime)
                        Text(note).font(.body(14)).italic().foregroundStyle(Theme.text)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading).card()
                }
                VStack(alignment: .leading, spacing: 10) {
                    Text("PROGRESSION").font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
                    ForEach(exercise.progression, id: \.self) { p in
                        let parts = p.weeks.split(separator: "–").compactMap { Int($0) }
                        let isCurrent = parts.count == 2
                            && Program.currentWeek() >= parts[0]
                            && Program.currentWeek() <= parts[1]
                        HStack {
                            Text("Wk \(p.weeks)")
                                .font(.body(13, weight: .bold))
                                .foregroundStyle(isCurrent ? Theme.lime : Theme.muted)
                                .frame(width: 70, alignment: .leading)
                            Text("\(p.sets)×\(p.reps)")
                                .font(.body(14, weight: .semibold))
                                .foregroundStyle(isCurrent ? Theme.text : Theme.muted.opacity(0.7))
                            Spacer()
                            if let t = p.tempo {
                                Text(t).font(.body(12)).foregroundStyle(isCurrent ? Theme.muted : Theme.muted.opacity(0.5))
                            }
                            if isCurrent {
                                Image(systemName: "chevron.left.circle.fill")
                                    .font(.system(size: 14)).foregroundStyle(Theme.lime)
                            }
                        }
                        .padding(.horizontal, 10).padding(.vertical, isCurrent ? 8 : 4)
                        .background(isCurrent ? Theme.lime.opacity(0.09) : .clear)
                        .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading).card()
            }
            .padding(16)
        }
        .background(Theme.bg)
        .navigationTitle(exercise.name)
        .toolbarTitleDisplayMode(.inline)
    }

    private func section(_ title: String, _ body: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title.uppercased()).font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
            Text(body).font(.body(14)).foregroundStyle(Theme.text)
        }
        .frame(maxWidth: .infinity, alignment: .leading).card()
    }

    private func list(_ title: String, _ items: [String], color: Color, prefix: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title.uppercased()).font(.body(11, weight: .bold)).tracking(2).foregroundStyle(Theme.muted)
            ForEach(items, id: \.self) { Text("\(prefix) \($0)").font(.body(14)).foregroundStyle(color) }
        }
        .frame(maxWidth: .infinity, alignment: .leading).card()
    }
}
