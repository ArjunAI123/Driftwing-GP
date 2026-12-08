import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// A race on the path (or a free race from the garage): briefing → race → result with medals.
public struct RaceNodeView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    let nodeID: String?
    let trackID: String
    /// This week's challenge: bests are kept for the week, and gold is the target.
    var weekly = false
    @StateObject private var rc = Local<RaceController?>(nil)
    @StateObject private var paused = Local(false)
    @StateObject private var result = Local<RaceResult?>(nil)
    @StateObject private var pit = Local(PitStop())
    @StateObject private var showGraph = Local(false)

    /// The boss race's pit stop: three questions, each right first time worth a second off.
    struct PitStop {
        var questions: [Curriculum.Question] = []
        var index = 0
        var attempt: QuestionAttempt?
        var right = 0
        /// The question on screen has had its one try.
        var answered = false
        var lastCorrect = false
        var open = false
        var done = false
        var bonus: Double { Double(right) * ProgressEngine.pitBonusPerAnswer }
    }

    struct RaceResult { var time: Double; var medal: Medals.Kind?; var passed: Bool; var newBest: Bool; var reward: ProgressEngine.Reward
        /// Your time minus the ghost's, when you raced one.
        var ghostGap: Double? = nil
        /// Boss races: the pit-stop bonus and the goal it was measured against.
        var pitBonus: Double? = nil
        var goal: Double? = nil
        /// Weekly challenge: a new best for the week.
        var weeklyBest = false
        /// What the car did, for the speed graph.
        var telemetry = Telemetry() }

    public init(nodeID: String?, trackID: String, weekly: Bool = false) { self.nodeID = nodeID; self.trackID = trackID; self.weekly = weekly }

    private var race: Curriculum.Race? { nodeID.flatMap { model.curriculum.node($0)?.race } }
    private var laps: Int { race?.laps ?? 1 }
    private var medals: Medals? { Self.medals(trackID) }
    /// The last race of a world (not in the playground's short demo).
    private var isBoss: Bool { !model.isPlayground && nodeID.map(model.engine.isBoss) == true }
    /// The time to beat before the pit-stop bonus: the boss goal, or the race's own goal.
    private var baseGoal: Double? {
        guard isBoss, let id = nodeID else { return race?.goalTime }
        return model.engine.bossGoal(nodeID: id, medals: medals, misses: model.engine.bossMisses(model.progress, nodeID: id))
    }
    /// What the raw race time must beat: the goal plus whatever the pit stop earned.
    private var goal: Double? { baseGoal.map { $0 + (isBoss ? pit.value.bonus : 0) } }
    private var ghostKey: String { Ghost.key(track: trackID, laps: laps) }
    private var ghostOn: Bool { model.progress.raceGhost ?? true }

    /// Medal times come from a full reference lap, so work them out once per course.
    private static var medalCache: [String: Medals] = [:]
    static func medals(_ id: String) -> Medals? {
        let T = Courses.track(id)
        guard !T.isSprint else { return nil }
        if let m = medalCache[id] { return m }
        let m = Medals.compute(T)
        medalCache[id] = m
        return m
    }

    public var body: some View {
        ZStack {
            if let r = result.value { resultView(r) }
            else if pit.value.open && rc.value == nil { pitStopView }
            else if let c = rc.value {
                RaceView(controller: c, car: model.car, color: model.progress.carColor) { paused.value = true }
                    .onChange(of: c.phase) { _, p in if p == .finished { DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { finish(c) } } }
                if paused.value {
                    PauseMenu(onResume: { paused.value = false; rc.value?.recenter() }, onRestart: { start() }, onQuit: { model.popToPath() })
                }
            } else { briefing }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background {
            // the animated backdrop only around the race, never behind the 3D view itself
            if rc.value == nil || result.value != nil { AppBackdrop() } else { Theme.bg.ignoresSafeArea() }
        }
        .foregroundStyle(.white)
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    private var briefing: some View {
        let T = Courses.track(trackID)
        return HStack(spacing: 28) {
            TrackMap(track: T)
                .padding(12)
                .background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 22))
                .overlay(RoundedRectangle(cornerRadius: 22).stroke(.white.opacity(0.1), lineWidth: 1))
                .shadow(color: .black.opacity(0.35), radius: 18, y: 8)
                .frame(maxWidth: large ? 560 : 360, maxHeight: large ? 520 : 320)
            VStack(spacing: 16) {
            if isBoss {
                Label("BOSS RACE", systemImage: "crown.fill").font(.headline.weight(.black)).foregroundStyle(.black)
                    .padding(.horizontal, 12).padding(.vertical, 5)
                    .background(LinearGradient(colors: [Color(hex: "#ffd84d"), Color(hex: "#ff7a45")], startPoint: .leading, endPoint: .trailing), in: Capsule())
                    .fixedSize()
                    .accessibilityIdentifier("race.boss")
            }
            if weekly {
                Label("WEEKLY CHALLENGE", systemImage: "calendar").font(.headline.weight(.black)).foregroundStyle(.black)
                    .padding(.horizontal, 12).padding(.vertical, 5).background(Theme.sky, in: Capsule()).fixedSize()
                    .accessibilityIdentifier("race.weekly")
                if let best = model.engine.weeklyBest(model.progress, now: model.now) {
                    Text("Your best this week: \(String(format: "%.2f", Double(best) / 1000)) s").font(.headline).foregroundStyle(Theme.sky)
                }
            }
            Text(T.def.name).titleFont(large ? 48 : 34)
            Text(race?.briefing ?? T.def.tag).font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
            if let m = medals {
                HStack(spacing: 16) {
                    ForEach(Medals.Kind.allCases.reversed(), id: \.self) { k in
                        VStack { Image(systemName: "medal.fill").foregroundStyle(medalColor(k)); Text(String(format: "%.1f s", m.time(k))).font(.caption.monospacedDigit()) }
                    }
                }
            }
            if let best = model.progress.bestTimes[trackID] { Text("Your best: \(String(format: "%.2f", Double(best) / 1000)) s").foregroundStyle(Theme.dim) }
            if let g = model.ghosts?.load(ghostKey) {
                Toggle(isOn: Binding(get: { ghostOn }, set: { v in model.update { $0.raceGhost = v } })) {
                    Label("Race your ghost (\(String(format: "%.2f", Double(g.ms) / 1000)) s)", systemImage: "car.side.fill").font(.subheadline.weight(.semibold))
                }
                .tint(Theme.sky).frame(maxWidth: 330).accessibilityIdentifier("race.ghostToggle")
            }
            if isBoss, let g = baseGoal {
                Text(pit.value.done
                     ? "Beat \(String(format: "%.1f", g)) s. Your pit crew took \(Int(pit.value.bonus)) s off, so finish under \(String(format: "%.1f", g + pit.value.bonus)) s."
                     : "Beat \(String(format: "%.1f", g)) s\(medals == nil || laps > 1 ? "" : model.engine.bossMisses(model.progress, nodeID: nodeID ?? "") >= ProgressEngine.bossMissesBeforeEasier ? " (eased to bronze)" : " (silver)"). First, a pit stop: every question you get right first time takes 1 s off your time.")
                    .font(.headline).foregroundStyle(Theme.accent).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                    .accessibilityIdentifier("race.bossGoal")
            }
            if isBoss && !pit.value.done {
                BigButton(title: "Pit stop", systemImage: "wrench.and.screwdriver.fill", id: "race.pitStop") { startPitStop() }
            } else {
                BigButton(title: "Race!", systemImage: "flag.checkered", id: "race.start") { start() }
            }
            Button("Back") { model.popToPath() }.foregroundStyle(Theme.sky)
            }
            .frame(maxWidth: 460)
        }
        .padding(24)
    }

    private func start() {
        let T = Courses.track(trackID)
        let run = RaceRun(track: T, car: model.car, laps: laps, params: Autopilot.raceParams)
        let ghost = ghostOn ? model.ghosts?.load(ghostKey) : nil
        rc.value = RaceController(mode: .race(run, goalTime: goal, medals: medals), settings: model.progress.controls, ghost: ghost, units: .ms)
        paused.value = false; result.value = nil
    }

    private func finish(_ c: RaceController) {
        guard result.value == nil else { return }
        let run = c.run, t = run.time
        let medal = laps == 1 ? medals?.medal(for: t) : nil
        let goal = goal
        let passed = goal.map { t < $0 } ?? true
        if isBoss, !passed, let id = nodeID { model.update { model.engine.noteBossMiss(&$0, nodeID: id) } }
        let prevBest = model.progress.bestTimes[trackID]
        var reward = ProgressEngine.Reward(xp: 0, streakExtended: false, masteryUp: false)
        let before = model.progress
        model.update { reward = model.engine.completeRace(&$0, nodeID: nodeID, track: trackID, time: t, medal: medal, passed: passed, now: model.now) }
        if let id = nodeID { model.checkMilestone(nodeID: id, before: before) }
        var weeklyBest = false
        if weekly { model.update { weeklyBest = model.engine.recordWeekly(&$0, time: t, gold: medals?.gold, now: model.now) } }
        let ghostGap = c.ghost.map { t - Double($0.ms) / 1000 }
        if var g = run.finishedGhost() { g.trackID = ghostKey; _ = try? model.ghosts?.saveIfBest(g) }
        model.notePlayTime()
        Announce.say((passed ? "Finished in " : "So close. ") + String(format: "%.2f seconds", t) + (medal.map { ", \($0.rawValue) medal" } ?? ""))
        result.value = RaceResult(time: t, medal: medal, passed: passed, newBest: prevBest.map { Int(t * 1000) < $0 } ?? true, reward: reward, ghostGap: ghostGap,
                                  pitBonus: isBoss ? pit.value.bonus : nil, goal: goal, weeklyBest: weeklyBest, telemetry: run.telemetry)
    }

    private func resultView(_ r: RaceResult) -> some View {
        // the result on the left, what next on the right (fits a phone in landscape)
        HStack(spacing: 32) {
            VStack(spacing: 12) {
                Text(r.passed ? (r.newBest ? "New best!" : "Finished!") : "So close!").titleFont(34).accessibilityIdentifier("raceresult.title")
                Text(String(format: "%.2f s", r.time)).font(.system(size: 52, weight: .black, design: .rounded)).monospacedDigit().minimumScaleFactor(0.6)
                if let m = r.medal {
                    Label("\(m.rawValue.capitalized) medal", systemImage: "medal.fill").font(.title2.weight(.heavy)).foregroundStyle(medalColor(m))
                }
                if let m = medals, let next = nextMedal(after: r.medal), r.medal != .author {
                    Text("\(next.rawValue.capitalized): \(String(format: "%.1f", m.time(next))) s, \(String(format: "%.1f", max(0, r.time - m.time(next)))) s faster")
                        .font(.callout).foregroundStyle(Theme.dim)
                }
                if let g = r.ghostGap {
                    Label(g < 0 ? String(format: "%.2f s faster than your ghost", -g) : String(format: "%.2f s behind your ghost", g), systemImage: "car.side.fill")
                        .font(.callout.weight(.semibold)).foregroundStyle(g < 0 ? Theme.good : Theme.dim)
                        .accessibilityIdentifier("raceresult.ghost")
                }
                if let b = r.pitBonus {
                    Label("Pit stop: −\(Int(b)) s, so it counts as \(String(format: "%.2f", r.time - b)) s", systemImage: "wrench.and.screwdriver.fill")
                        .font(.callout.weight(.semibold)).foregroundStyle(Theme.accent).accessibilityIdentifier("raceresult.pit")
                }
                if let g = r.goal, !r.passed {
                    Text(r.pitBonus != nil ? "Count under \(String(format: "%.1f", g - (r.pitBonus ?? 0))) s to beat the boss." : "Finish under \(String(format: "%.1f", g)) s to pass.").font(.title3)
                }
                Label("+\(r.reward.xp) XP", systemImage: "bolt.fill").foregroundStyle(Theme.accent).font(.title3.weight(.bold))
                if weekly {
                    Label(r.weeklyBest ? "New best this week!" : "Best this week: \(String(format: "%.2f", Double(model.engine.weeklyBest(model.progress, now: model.now) ?? 0) / 1000)) s",
                          systemImage: "calendar").font(.callout.weight(.semibold)).foregroundStyle(Theme.sky).accessibilityIdentifier("raceresult.weekly")
                }
                if r.reward.goalReached { DailyGoalBadge(goal: model.engine.dailyGoal(model.progress), freezeEarned: r.reward.freezeEarned) }
            }
            .frame(maxWidth: 380)
            VStack(spacing: 14) {
                BigButton(title: "Race again", systemImage: "arrow.counterclockwise", color: Theme.sky, id: "raceresult.retry") { start() }
                Button { showGraph.value = true } label: {
                    Label("Your speed graph", systemImage: "chart.xyaxis.line").font(.headline.weight(.heavy))
                }
                .foregroundStyle(Theme.accent).accessibilityIdentifier("raceresult.graph")
                BigButton(title: "Back to the map", systemImage: "map.fill", id: "raceresult.continue") { model.popToPath() }
            }
            .frame(maxWidth: 320)
        }
        .padding(24)
        .overlay { if r.medal != nil || (r.newBest && r.passed) { Confetti() } }
        .sheet(isPresented: $showGraph.value) { RaceGraphSheet(telemetry: r.telemetry, track: Courses.track(trackID).def.name) }
    }

    private func startPitStop() {
        guard let id = nodeID else { return }
        let qs = model.engine.pitStopQuestions(nodeID: id, seed: UInt64(abs(Int(Date().timeIntervalSince1970))), progress: model.progress)
        guard !qs.isEmpty else { pit.value.done = true; return }
        pit.value = PitStop(questions: qs, attempt: QuestionAttempt(question: qs[0], fallbackHint: nil), open: true)
    }

    private func pitAnswer(_ c: Int?, _ n: Double?, _ b: Bool?) {
        guard var a = pit.value.attempt, !pit.value.answered else { return }
        let r = a.submit(choice: c, number: n, bool: b)
        pit.value.attempt = a
        pit.value.answered = true
        pit.value.lastCorrect = r == .correct
        if r == .correct { pit.value.right += 1 }
        Feedback.play(r == .correct ? .correct : .wrong)
        if let concept = model.engine.concept(ofQuestion: a.original.id) {
            model.update { model.engine.recordAnswer(&$0, concept: concept, correct: r == .correct, review: true, now: model.now) }
        }
    }

    private func pitNext() {
        var p = pit.value
        p.index += 1; p.answered = false
        if p.index >= p.questions.count {
            p.open = false; p.done = true; p.attempt = nil
            Feedback.play(.complete)
        } else {
            p.attempt = QuestionAttempt(question: p.questions[p.index], fallbackHint: nil)
        }
        pit.value = p
    }

    private var pitStopView: some View {
        let p = pit.value
        return VStack(spacing: 14) {
            HStack(spacing: 14) {
                Button { pit.value.open = false } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Close").accessibilityIdentifier("pit.close")
                ProgressBar(value: Double(p.index) / Double(max(1, p.questions.count)))
                Label(p.right == 0 ? "Pit stop" : "Pit stop: −\(p.right) s", systemImage: "wrench.and.screwdriver.fill")
                    .font(.headline.weight(.heavy)).foregroundStyle(Theme.accent).lineLimit(1).fixedSize()
                    .accessibilityIdentifier("pit.bonus")
            }
            ScrollView {
                VStack(spacing: 16) {
                    if let a = p.attempt {
                        QuestionView(attempt: a) { c, n, b in pitAnswer(c, n, b) }
                            .id(a.question.id).disabled(p.answered)
                        if p.answered {
                            FeedbackFooter(correct: p.lastCorrect,
                                           text: p.lastCorrect ? "Right! 1 s off your race time. \(a.question.explain)" : "Not this time. \(a.slip.map { $0 + " " } ?? "")\(a.question.explain)",
                                           title: p.index + 1 < p.questions.count ? "Next" : "To the start line", systemImage: "arrow.right", id: "pit.next") { pitNext() }
                        }
                    }
                }
                .frame(maxWidth: 640).frame(maxWidth: .infinity)
            }
        }
        .padding(20)
    }

    /// The next medal up from `m` (bronze if none yet).
    private func nextMedal(after m: Medals.Kind?) -> Medals.Kind? {
        let order: [Medals.Kind] = [.bronze, .silver, .gold, .author]
        guard let m else { return .bronze }
        return order.firstIndex(of: m).flatMap { $0 + 1 < order.count ? order[$0 + 1] : nil }
    }
}

func medalColor(_ k: Medals.Kind) -> Color {
    switch k { case .author: Color(hex: "#3ddc84"); case .gold: Color(hex: "#f6c443"); case .silver: Color(hex: "#c8d1df"); case .bronze: Color(hex: "#c98149") }
}

/// After a race: the speed–time graph of the run, and the maths of its average speed.
struct RaceGraphSheet: View {
    let telemetry: Telemetry
    let track: String
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        let t = telemetry
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    Label("Your run on \(track)", systemImage: "chart.xyaxis.line").font(.title2.weight(.heavy))
                    Spacer()
                    Button { dismiss() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                        .accessibilityLabel("Close").accessibilityIdentifier("graph.close")
                }
                TelemetryChart(telemetry: t, graph: .speed, flights: []).frame(height: 200)
                Text("Where the line dips, the car slowed for a corner. Flat at the top means cruising at full speed.")
                    .font(.subheadline).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
                Grid(alignment: .leading, horizontalSpacing: 14, verticalSpacing: 8) {
                    GridRow { Text("Top speed").foregroundStyle(Theme.dim); Text(String(format: "%.0f m/s (%.0f km/h)", t.maxSpeed, t.maxSpeed * 3.6)) }
                    GridRow { Text("Distance").foregroundStyle(Theme.dim); Text("\(Expr.format(t.distance.rounded())) m") }
                    GridRow { Text("Time").foregroundStyle(Theme.dim); Text(String(format: "%.1f s", t.duration)) }
                    GridRow { Text("Braking").foregroundStyle(Theme.dim); Text("\(Int((t.brakingFraction * 100).rounded()))% of the race") }
                    if t.airtime > 0.2 { GridRow { Text("In the air").foregroundStyle(Theme.dim); Text(String(format: "%.1f s", t.airtime)) } }
                }
                .font(.headline.monospacedDigit())
                VStack(alignment: .leading, spacing: 4) {
                    Text("Average speed = distance ÷ time").font(.headline)
                    Text(String(format: "= %@ m ÷ %.1f s = %.1f m/s", Expr.format(t.distance.rounded()), t.duration, t.averageSpeed))
                        .font(.system(.title3, design: .monospaced).weight(.bold)).foregroundStyle(Theme.accent)
                    Text("That's lower than the top speed because of the corners: the average counts the slow parts too.")
                        .font(.subheadline).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
                }
                .padding(14).frame(maxWidth: .infinity, alignment: .leading)
                .background(Theme.card, in: RoundedRectangle(cornerRadius: 16))
                .accessibilityElement(children: .combine).accessibilityIdentifier("graph.average")
            }
            .padding(20)
        }
        .background(Theme.bg.ignoresSafeArea())
        .foregroundStyle(.white)
    }
}
