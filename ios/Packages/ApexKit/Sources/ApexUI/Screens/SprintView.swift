import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// Pit Stop Sprint: 60 seconds of quick mental physics. Four choices per question; a wrong answer
/// costs three seconds and shows its working; every fifth right answer in a row scores double.
struct SprintView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.verticalSizeClass) private var vClass
    private var short: Bool { vClass == .compact }

    @StateObject private var round = Local<SprintRound?>(nil)
    @StateObject private var started = Local<Date?>(nil)
    @StateObject private var result = Local<Summary?>(nil)
    /// The last answer: right or wrong, and which answer number it was, for a brief "+1" or "−3 s".
    @StateObject private var flash = Local<(right: Bool, id: Int)?>(nil)

    struct Summary { let score: Int; let answered: Int; let bestCombo: Int; let missed: [String]; let xp: Int; let newBest: Bool; let best: Int; let goalReached: Bool; let freezeEarned: Bool }

    private static let isTesting = ProcessInfo.processInfo.arguments.contains("-uitest")
    /// "-uitest-sprint-seconds 6": a short round for UI tests.
    private static var length: Double {
        let a = ProcessInfo.processInfo.arguments
        if let i = a.firstIndex(of: "-uitest-sprint-seconds"), i + 1 < a.count, let s = Double(a[i + 1]) { return s }
        return Sprint.seconds
    }

    var body: some View {
        VStack(spacing: short ? 10 : 16) {
            HStack(spacing: 14) {
                Button { model.path.removeLast() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Close").accessibilityIdentifier("sprint.close")
                Label("Pit Stop Sprint", systemImage: "stopwatch.fill").font(.headline.weight(.heavy)).foregroundStyle(Theme.accent)
                Spacer()
                if let best = model.progress.sprintBest {
                    Label("Best \(best)", systemImage: "trophy.fill").font(.subheadline.weight(.bold)).foregroundStyle(Theme.dim)
                        .accessibilityIdentifier("sprint.best")
                }
            }
            if let s = result.value {
                CenteredScroll { summary(s).frame(maxWidth: 560) }
            } else if let r = round.value, let t0 = started.value {
                TimelineView(.animation(minimumInterval: 0.1)) { ctx in
                    let elapsed = ctx.date.timeIntervalSince(t0)
                    playing(r, left: r.timeLeft(elapsed: elapsed))
                        .onChange(of: r.over(elapsed: elapsed)) { _, over in if over { finish() } }
                }
            } else {
                CenteredScroll { intro.frame(maxWidth: 560) }
            }
        }
        .padding(short ? 14 : 20).background(AppBackdrop()).foregroundStyle(.white)
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    // MARK: screens

    private var intro: some View {
        VStack(spacing: short ? 10 : 16) {
            if !short { Image(systemName: "stopwatch.fill").font(.system(size: 64)).foregroundStyle(Theme.accent) }
            Text("60 seconds. How many can you get?").titleFont(short ? 24 : 30).multilineTextAlignment(.center)
            VStack(alignment: .leading, spacing: short ? 5 : 8) {
                rule("checkmark.circle.fill", Theme.good, "Tap the right answer. Today's topics: \(ListFormatter.localizedString(byJoining: model.engine.sprintKinds(model.progress).map(\.title))).")
                rule("flame.fill", .orange, "Every 5th right answer in a row scores double.")
                rule("xmark.circle.fill", Theme.bad, "A wrong answer costs 3 seconds, so think before you tap.")
                rule("star.fill", Theme.accent, "Your first round each day earns XP.")
            }
            .padding(short ? 12 : 16).background(Theme.card.opacity(0.8), in: RoundedRectangle(cornerRadius: 18))
            BigButton(title: "Go!", systemImage: "flag.checkered", id: "sprint.go") { start() }
        }
    }

    private func rule(_ icon: String, _ color: Color, _ text: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            Image(systemName: icon).foregroundStyle(color).frame(width: 24)
            Text(text).fixedSize(horizontal: false, vertical: true)
        }
    }

    private func playing(_ r: SprintRound, left: Double) -> some View {
        VStack(spacing: short ? 10 : 18) {
            HStack(spacing: 14) {
                clock(left: left, length: r.length)
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(r.score)").font(.system(size: short ? 30 : 40, weight: .black, design: .rounded)).monospacedDigit()
                        .contentTransition(.numericText()).accessibilityIdentifier("sprint.score")
                    Text("points").font(.caption.weight(.bold)).foregroundStyle(Theme.dim)
                }
                if let f = flash.value, f.id == r.answered {
                    Text(f.right ? (r.combo % 5 == 0 ? "+2" : "+1") : "−3 s").font(.title3.weight(.black))
                        .foregroundStyle(f.right ? Theme.good : Theme.bad)
                        .id(f.id).transition(.asymmetric(insertion: .move(edge: .bottom).combined(with: .opacity), removal: .opacity))
                }
                Spacer()
                if r.combo >= 2 {
                    Label("\(r.combo) in a row", systemImage: "flame.fill").font(.headline.weight(.heavy))
                        .foregroundStyle(r.combo % 5 == 4 ? .yellow : .orange)
                        .padding(.horizontal, 12).padding(.vertical, 6).background(Color.orange.opacity(0.18), in: Capsule())
                        .transition(.scale.combined(with: .opacity))
                }
            }
            .animation(.spring(response: 0.3, dampingFraction: 0.7), value: r.combo)
            Text(r.question.prompt).font(.system(size: short ? 24 : 32, weight: .heavy, design: .rounded))
                .multilineTextAlignment(.center).minimumScaleFactor(0.6).lineLimit(2)
                .frame(maxWidth: .infinity).padding(.vertical, short ? 4 : 12)
                .id(r.question.id).transition(.push(from: .trailing))
                .accessibilityIdentifier("sprint.prompt")
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                ForEach(Array(r.question.choices.enumerated()), id: \.offset) { i, c in choiceButton(i, c, r) }
            }
            .frame(maxWidth: 640)
            if let miss = r.lastMiss {
                Label("Last one: \(miss.working)", systemImage: "lightbulb.fill").font(.subheadline.weight(.semibold)).foregroundStyle(Theme.accent)
                    .padding(.horizontal, 12).padding(.vertical, 8).background(Theme.card.opacity(0.9), in: Capsule())
                    .accessibilityIdentifier("sprint.working")
            }
            Spacer(minLength: 0)
        }
        .animation(.easeOut(duration: 0.2), value: r.question.id)
    }

    private func choiceButton(_ i: Int, _ text: String, _ r: SprintRound) -> some View {
        let tint = Theme.cardHi
        return Button { tap(i) } label: {
            Text(text).font(.system(size: short ? 20 : 24, weight: .bold, design: .rounded)).monospacedDigit()
                .frame(maxWidth: .infinity, minHeight: short ? 50 : 70)
                .background(tint, in: RoundedRectangle(cornerRadius: 16))
                .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(.white.opacity(0.15)))
        }
        .buttonStyle(PressableStyle())
        .accessibilityIdentifier("sprint.choice.\(i)")
        // UI tests need to know which one is right
        .accessibilityValue(Self.isTesting && i == r.question.correct ? "answer" : "")
    }

    private func clock(left: Double, length: Double) -> some View {
        let frac = max(0, min(1, left / length))
        let color: Color = left < 10 ? Theme.bad : left < 20 ? .orange : Theme.good
        return ZStack {
            Circle().stroke(.white.opacity(0.12), lineWidth: 7)
            Circle().trim(from: 0, to: frac).stroke(color, style: StrokeStyle(lineWidth: 7, lineCap: .round)).rotationEffect(.degrees(-90))
            Text("\(Int(left.rounded(.up)))").font(.system(size: short ? 18 : 22, weight: .black, design: .rounded)).monospacedDigit()
        }
        .frame(width: short ? 52 : 66, height: short ? 52 : 66)
        .accessibilityElement().accessibilityLabel("\(Int(left.rounded(.up))) seconds left").accessibilityIdentifier("sprint.clock")
    }

    private func summary(_ s: Summary) -> some View {
        VStack(spacing: 14) {
            Image(systemName: s.newBest ? "trophy.fill" : "flag.checkered").font(.system(size: short ? 44 : 60)).foregroundStyle(Theme.accent)
            Text(s.newBest ? "New best: \(s.score)!" : "\(s.score) points").titleFont(short ? 26 : 32).accessibilityIdentifier("sprint.result")
            HStack(spacing: 10) {
                tile("\(s.answered)", "answered", "checklist")
                tile("\(s.bestCombo)", "best run", "flame.fill")
                tile("\(s.best)", "your best", "trophy.fill")
            }
            Text(s.xp > 0 ? "+\(s.xp) XP" : "XP comes from your first round each day: play again for fun!")
                .font(.headline).foregroundStyle(s.xp > 0 ? Theme.accent : Theme.dim).multilineTextAlignment(.center)
                .accessibilityIdentifier("sprint.xp")
            if s.goalReached { DailyGoalBadge(goal: model.engine.dailyGoal(model.progress), freezeEarned: s.freezeEarned) }
            if !s.missed.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Label("Worth another look", systemImage: "scope").font(.headline)
                    Text(s.missed.suffix(3).joined(separator: "  ·  ")).foregroundStyle(Theme.dim)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding().background(Theme.card.opacity(0.8), in: RoundedRectangle(cornerRadius: 16))
                .accessibilityIdentifier("sprint.missed")
            }
            if model.hasSeveralPlayers { familyBoard }
            BigButton(title: "Play again", systemImage: "arrow.clockwise", id: "sprint.again") { start() }
            Button("Back to the map") { model.path.removeLast() }.font(.headline).foregroundStyle(Theme.dim).accessibilityIdentifier("sprint.done")
        }
    }

    /// Everyone on this device who has played, best score first.
    private var familyBoard: some View {
        let rows = model.playerSummaries.filter { $0.sprintBest != nil }.sorted { ($0.sprintBest ?? 0) > ($1.sprintBest ?? 0) }
        return VStack(alignment: .leading, spacing: 8) {
            Label("Family board", systemImage: "person.3.fill").font(.headline)
            ForEach(Array(rows.enumerated()), id: \.element.id) { i, r in
                HStack(spacing: 10) {
                    Text("\(i + 1)").font(.headline.weight(.black)).foregroundStyle(i == 0 ? Theme.accent : Theme.dim).frame(width: 22)
                    PlayerAvatar(player: r.player, size: 28)
                    Text(r.player.name).font(.headline).fontWeight(r.player.id == model.player.id ? .heavy : .regular)
                    Spacer()
                    Text("\(r.sprintBest ?? 0)").font(.headline.weight(.black)).monospacedDigit()
                }
                .accessibilityElement(children: .combine)
            }
            let waiting = model.playerSummaries.filter { $0.sprintBest == nil }.map(\.player.name)
            if !waiting.isEmpty {
                Text("Not played yet: \(ListFormatter.localizedString(byJoining: waiting))").font(.subheadline).foregroundStyle(Theme.dim)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding().background(Theme.card.opacity(0.8), in: RoundedRectangle(cornerRadius: 16))
        .accessibilityIdentifier("sprint.family")
    }

    private func tile(_ value: String, _ label: String, _ icon: String) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon).foregroundStyle(Theme.accent)
            Text(value).font(.title2.weight(.black)).monospacedDigit()
            Text(label).font(.caption.weight(.semibold)).foregroundStyle(Theme.dim)
        }
        .frame(maxWidth: .infinity).padding(.vertical, 12).background(Theme.card.opacity(0.8), in: RoundedRectangle(cornerRadius: 14))
    }

    // MARK: actions

    private func start() {
        result.value = nil
        flash.value = nil
        round.value = SprintRound(seed: UInt64(model.now.timeIntervalSince1970 * 1000), length: Self.length, kinds: model.engine.sprintKinds(model.progress))
        started.value = Date()
    }

    private func tap(_ i: Int) {
        guard var r = round.value, let t0 = started.value, !r.over(elapsed: Date().timeIntervalSince(t0)) else { return }
        let right = r.answer(i)
        flash.value = (right, r.answered)
        Feedback.play(right ? .correct : .wrong)
        round.value = r
    }

    private func finish() {
        guard let r = round.value, result.value == nil else { return }
        var out: (reward: ProgressEngine.Reward, newBest: Bool)?
        model.update { out = model.engine.completeSprint(&$0, score: r.score, now: model.now) }
        Feedback.play(.complete)
        result.value = Summary(score: r.score, answered: r.answered, bestCombo: r.bestCombo, missed: r.missed, xp: out?.reward.xp ?? 0,
                               newBest: out?.newBest ?? false, best: model.progress.sprintBest ?? r.score,
                               goalReached: out?.reward.goalReached ?? false, freezeEarned: out?.reward.freezeEarned ?? false)
        round.value = nil
        started.value = nil
    }
}
