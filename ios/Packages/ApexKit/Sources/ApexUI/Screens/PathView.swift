import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The learning path: worlds and units as a winding trail of lesson and race nodes.
public struct PathView: View {
    @Environment(AppModel.self) private var model
    @StateObject private var gate = Local<GatePurpose?>(nil)
    /// Badges just earned, shown briefly in a banner.
    @StateObject private var newBadges = Local<[Badge]>([])
    @Environment(\.verticalSizeClass) private var vClass
    public init() {}

    enum GatePurpose: Identifiable { case parent; var id: Int { 0 } }

    public var body: some View {
        VStack(spacing: 0) {
            header
            ScrollViewReader { proxy in
                ScrollView {
                    VStack(spacing: 28) {
                        if let c = model.dueReviews.first, let concept = model.curriculum.concept(c) {
                            reviewCard(concept)
                        }
                        if !model.isPlayground && !model.engine.warmUpDone(model.progress, now: model.now)
                            && !model.engine.warmUpQuestions(model.progress, subject: model.subjectID, now: model.now).isEmpty {
                            warmUpCard
                        }
                        if !model.isPlayground && !model.engine.puzzleDone(model.progress, now: model.now),
                           let pz = model.engine.todaysPuzzle(model.progress, subject: model.subjectID, now: model.now) {
                            puzzleCard(pz)
                        }
                        if !model.isPlayground && model.progress.nodes.values.contains(where: \.completed) { weeklyCard; sprintCard }
                        if !model.isPlayground, case let n = model.engine.mistakes(model.progress, subject: model.subjectID).count, n > 0 {
                            mistakesCard(n)
                        }
                        if model.hasCourseChoice, let s = model.subject { courseBanner(s) }
                        ForEach(model.curriculum.worlds(in: model.subjectID)) { w in worldSection(w) }
                    }
                    .padding(.vertical, 24).frame(maxWidth: 720).frame(maxWidth: .infinity)
                }
                // bring the next thing to play into view (phones in landscape show only a couple of nodes)
                .onAppear { scrollToNext(proxy) }
                .onChange(of: model.subjectID) { _, _ in scrollToNext(proxy) }
            }
        }
        .background(CourseBackdrop(colors: model.subject.map { [Color(hex: $0.color), Color(hex: $0.color2)] } ?? [Theme.accent]))
        .foregroundStyle(.white)
        .sheet(item: $gate.value) { purpose in
            ParentGateView {
                gate.value = nil
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { model.open(.parent) }
            } onCancel: { gate.value = nil }
        }
        .overlay(alignment: .top) {
            if let m = model.storeMessage {
                HStack(spacing: 10) {
                    Image(systemName: model.entitled ? "checkmark.seal.fill" : "info.circle.fill")
                    Text(m).font(.subheadline.weight(.semibold)).fixedSize(horizontal: false, vertical: true)
                    Button { model.storeMessage = nil } label: { Image(systemName: "xmark.circle.fill") }.accessibilityLabel("Dismiss")
                }
                .padding(.horizontal, 16).padding(.vertical, 12)
                .background(.ultraThinMaterial, in: Capsule())
                .padding(.top, 70).padding(.horizontal, 24)
                .transition(.move(edge: .top).combined(with: .opacity))
                .accessibilityIdentifier("path.storeMessage")
            }
        }
        .animation(.spring(response: 0.4, dampingFraction: 0.8), value: model.storeMessage)
        .overlay(alignment: .top) {
            if model.storeMessage == nil && !newBadges.value.isEmpty {
                BadgeBanner(badges: newBadges.value)
                    .padding(.top, 70).padding(.horizontal, 24)
                    .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .animation(.spring(response: 0.45, dampingFraction: 0.75), value: newBadges.value.map(\.id))
        .onAppear { showNewBadges() }
        .onChange(of: model.path.isEmpty) { _, _ in showNewBadges() }
        .onChange(of: model.celebration == nil) { _, _ in showNewBadges() }
        // a finished world or course is celebrated once the player is back on the map
        .modifier(CelebrationPresenter())
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    /// Back on the map with nothing else showing: announce badges earned since last time.
    private func showNewBadges() {
        guard !model.isPlayground, model.path.isEmpty, model.celebration == nil else { return }
        let fresh = model.engine.newBadges(model.progress)
        guard !fresh.isEmpty else { return }
        model.update { model.engine.markBadgesSeen(&$0) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
            newBadges.value = fresh
            Feedback.play(.unlock)
            DispatchQueue.main.asyncAfter(deadline: .now() + 6) { if newBadges.value.map(\.id) == fresh.map(\.id) { newBadges.value = [] } }
        }
    }

    private func scrollToNext(_ proxy: ScrollViewProxy) {
        if model.dueReviews.isEmpty, let next = model.engine.nextNode(model.progress) {
            DispatchQueue.main.async { withAnimation { proxy.scrollTo(next.id, anchor: .center) } }
        }
    }

    private var header: some View {
        HStack(spacing: 16) {
            // on a sideways phone the course button takes the title's place
            if !(model.hasCourseChoice && vClass == .compact) {
                Text("Formula Labs Education").titleFont(24).foregroundStyle(Theme.accent).lineLimit(1).fixedSize()
            }
            if model.hasCourseChoice, let s = model.subject {
                // the current course; tap to switch
                Button { model.open(.courses) } label: {
                    HStack(spacing: 6) {
                        Image(systemName: s.icon)
                        Text(s.title).lineLimit(1).fixedSize()
                        Image(systemName: "chevron.down").font(.caption.weight(.black))
                    }
                    .font(.subheadline.weight(.heavy)).foregroundStyle(Color.isLight(s.color) ? .black : .white)
                    .padding(.horizontal, 12).padding(.vertical, 7)
                    .background(s.gradient, in: Capsule())
                }
                .buttonStyle(PressableStyle())
                .accessibilityLabel("Course: \(s.title). Change course").accessibilityIdentifier("path.course")
            }
            Spacer()
            if model.hasSeveralPlayers {
                Button { model.choosingPlayer = true } label: { PlayerAvatar(player: model.player, size: 34) }
                    .buttonStyle(PressableStyle())
                    .accessibilityLabel("Playing as \(model.player.name). Switch player").accessibilityIdentifier("path.player")
            }
            StatsBar(hearts: model.hearts, streak: model.streak, xp: model.progress.xp,
                     today: model.engine.xpToday(model.progress, now: model.now), goal: model.engine.dailyGoal(model.progress),
                     freezes: model.engine.freezes(model.progress))
            Button { model.open(.formulaBook) } label: { Image(systemName: "book.closed.fill") }.accessibilityLabel("Formula Book").accessibilityIdentifier("path.book")
            if !model.isPlayground {
                Button { model.open(.lab) } label: { Image(systemName: "flask.fill") }.accessibilityLabel("Physics Lab").accessibilityIdentifier("path.lab")
            }
            Button { model.open(.garage) } label: { Image(systemName: "car.side.fill") }.accessibilityLabel("Garage").accessibilityIdentifier("path.garage")
            Button { model.open(.settings) } label: { Image(systemName: "gearshape.fill") }.accessibilityLabel("Settings").accessibilityIdentifier("path.settings")
            if !model.isPlayground {
                Button { gate.value = .parent } label: { Image(systemName: "person.2.fill") }.accessibilityLabel("For parents").accessibilityIdentifier("path.parents")
            }
        }
        .font(.title3.weight(.bold))
        .padding(.horizontal, 20).padding(.vertical, 12)
        .background(Theme.card.opacity(0.92))
    }

    /// The course at the top of the path: title, blurb and how far through it you are.
    private func courseBanner(_ s: Curriculum.Subject) -> some View {
        let prog = model.engine.subjectProgress(model.progress, subject: s.id)
        // dark text on bright course colours (yellow, lime), white on the rest
        let ink: Color = Color.isLight(s.color) ? .black : .white
        return Button { model.open(.courses) } label: {
            HStack(spacing: 16) {
                ZStack {
                    Circle().fill(.white.opacity(0.2)).frame(width: 64, height: 64)
                    Image(systemName: s.icon).font(.system(size: 30, weight: .black))
                }
                VStack(alignment: .leading, spacing: 4) {
                    Text(s.title).titleFont(26)
                    Text(s.blurb).font(.subheadline.weight(.medium)).foregroundStyle(ink.opacity(0.85))
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 8)
                ProgressRing(done: prog.done, total: prog.total).frame(width: 62, height: 62)
            }
            .foregroundStyle(ink)
            .padding(18)
            .background(s.gradient, in: RoundedRectangle(cornerRadius: 24))
            .shadow(color: Color(hex: s.color2).opacity(0.4), radius: 14, y: 8)
        }
        .buttonStyle(PressableStyle()).padding(.horizontal)
        .accessibilityLabel("\(s.title): \(prog.done) of \(prog.total) done. Change course")
        .accessibilityIdentifier("path.courseBanner")
    }

    /// Today's warm-up, until it's done.
    private var warmUpCard: some View {
        Button { model.open(.warmUp) } label: {
            HStack(spacing: 14) {
                Image(systemName: "sun.max.fill").font(.title).foregroundStyle(.orange)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Daily warm-up").font(.headline)
                    Text("5 quick questions with new numbers, from the topics you find hardest").font(.subheadline).foregroundStyle(Theme.dim)
                }
                Spacer()
                Text("+XP").font(.caption.weight(.black)).foregroundStyle(.black).padding(.horizontal, 8).padding(.vertical, 4).background(Theme.accent, in: Capsule())
                Image(systemName: "chevron.right")
            }
            .padding().background(Color.orange.opacity(0.16), in: RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.orange.opacity(0.35), lineWidth: 1))
        }
        .buttonStyle(PressableStyle()).padding(.horizontal).accessibilityIdentifier("path.warmUp")
    }

    /// One harder word problem a day that joins up topics already met.
    private func puzzleCard(_ pz: Puzzle) -> some View {
        let purple = Color(hex: "#b388ff")
        return Button { model.open(.puzzle) } label: {
            HStack(spacing: 14) {
                Image(systemName: "puzzlepiece.fill").font(.title).foregroundStyle(purple)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Puzzle of the day: \(pz.title)").font(.headline)
                    Text("A tougher problem in a few steps. Solve it first time for +\(ProgressEngine.puzzleXP.solved) XP").font(.subheadline).foregroundStyle(Theme.dim)
                }
                Spacer()
                Image(systemName: "chevron.right")
            }
            .padding().background(purple.opacity(0.14), in: RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(purple.opacity(0.35), lineWidth: 1))
        }
        .buttonStyle(PressableStyle()).padding(.horizontal).accessibilityIdentifier("path.puzzle")
    }

    /// Pit Stop Sprint: 60 seconds of quick mental physics, with the player's best.
    private var sprintCard: some View {
        let played = model.engine.sprintPlayedToday(model.progress, now: model.now)
        return Button { model.open(.sprint) } label: {
            HStack(spacing: 14) {
                Image(systemName: "stopwatch.fill").font(.title).foregroundStyle(Theme.sky)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Pit Stop Sprint").font(.headline)
                    Text(model.progress.sprintBest.map { "60 seconds of quick-fire physics. Your best: \($0)" } ?? "60 seconds of quick-fire physics. How many can you get?")
                        .font(.subheadline).foregroundStyle(Theme.dim)
                }
                Spacer()
                if !played {
                    Text("+XP").font(.caption.weight(.black)).foregroundStyle(.black).padding(.horizontal, 8).padding(.vertical, 4).background(Theme.accent, in: Capsule())
                }
                Image(systemName: "chevron.right")
            }
            .padding().background(Theme.sky.opacity(0.14), in: RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.sky.opacity(0.35), lineWidth: 1))
        }
        .buttonStyle(PressableStyle()).padding(.horizontal).accessibilityIdentifier("path.sprint")
    }

    /// This week's challenge track, with the gold time to beat and your best this week.
    private var weeklyCard: some View {
        let id = model.engine.weeklyTrack(model.now)
        let gold = RaceNodeView.medals(id)?.gold
        let best = model.engine.weeklyBest(model.progress, now: model.now).map { Double($0) / 1000 }
        let won = best.flatMap { b in gold.map { b <= $0 } } ?? false
        return Button { model.open(.weekly(id)) } label: {
            HStack(spacing: 14) {
                Image(systemName: won ? "calendar.badge.checkmark" : "calendar").font(.title).foregroundStyle(Theme.sky)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Weekly challenge: \(Courses.def(id)?.name ?? "")").font(.headline)
                    Text(best.map { b in won ? String(format: "Gold won! Your best: %.2f s", b) : String(format: "Your best: %.2f s. Gold: %.1f s", b, gold ?? 0) }
                         ?? (gold.map { String(format: "Beat the gold time, %.1f s. A new track every week", $0) } ?? "A new track every week"))
                        .font(.subheadline).foregroundStyle(Theme.dim)
                }
                Spacer()
                Image(systemName: "chevron.right")
            }
            .padding().background(Theme.sky.opacity(0.12), in: RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.sky.opacity(0.3), lineWidth: 1))
        }
        .buttonStyle(PressableStyle()).padding(.horizontal).accessibilityIdentifier("path.weekly")
    }

    /// Questions missed on the first try, until they're fixed.
    private func mistakesCard(_ n: Int) -> some View {
        Button { model.open(.mistakes) } label: {
            HStack(spacing: 14) {
                Image(systemName: "wrench.and.screwdriver.fill").font(.title).foregroundStyle(Theme.sky)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Fix your mistakes").font(.headline)
                    Text(n == 1 ? "1 question you missed, back with new numbers" : "\(n) questions you missed, back with new numbers").font(.subheadline).foregroundStyle(Theme.dim)
                }
                Spacer()
                Text("\(min(n, 5))").font(.caption.weight(.black)).foregroundStyle(.black).frame(minWidth: 22).padding(.vertical, 4).background(Theme.sky, in: Capsule())
                Image(systemName: "chevron.right")
            }
            .padding().background(Theme.sky.opacity(0.14), in: RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.sky.opacity(0.35), lineWidth: 1))
        }
        .buttonStyle(PressableStyle()).padding(.horizontal)
        .accessibilityLabel("Fix your mistakes: \(n) to fix").accessibilityIdentifier("path.mistakes")
    }

    private func reviewCard(_ c: Curriculum.Concept) -> some View {
        Button { model.open(.review(c.id)) } label: {
            HStack {
                Image(systemName: "arrow.triangle.2.circlepath").font(.title)
                VStack(alignment: .leading) {
                    Text("Time to practise").font(.headline)
                    Text("\(c.name): a quick 5-question review keeps it fresh").font(.subheadline).foregroundStyle(Theme.dim)
                }
                Spacer()
                Image(systemName: "chevron.right")
            }
            .padding().background(Theme.good.opacity(0.2), in: RoundedRectangle(cornerRadius: 18))
        }
        .buttonStyle(.plain).padding(.horizontal).accessibilityIdentifier("path.review")
    }

    private func worldSection(_ w: Curriculum.World) -> some View {
        VStack(spacing: 18) {
            worldBanner(w)
            ForEach(w.units) { u in
                VStack(spacing: 6) {
                    Text(u.title.uppercased()).font(.caption.weight(.heavy)).tracking(1.5).foregroundStyle(.white.opacity(0.85))
                        .padding(.horizontal, 14).padding(.vertical, 6)
                        .background(.white.opacity(0.08), in: Capsule())
                        .overlay(Capsule().stroke(Color(hex: w.color).opacity(0.35), lineWidth: 1))
                        .padding(.bottom, 8)
                    ForEach(Array(u.nodes.enumerated()), id: \.element.id) { k, n in
                        if k > 0 {
                            // a dotted trail from the last node to this one
                            PathConnector(from: Self.wiggle[(k - 1) % 7], to: Self.wiggle[k % 7],
                                          done: model.state(of: u.nodes[k - 1]) == .done)
                        }
                        NodeBubble(node: n, state: model.state(of: n), color: Color(hex: w.color), isNext: model.engine.nextNode(model.progress)?.id == n.id,
                                   isBoss: !model.isPlayground && model.engine.isBoss(n.id))
                            .offset(x: Self.wiggle[k % 7])
                            .onTapGesture { tap(n) }
                            .id(n.id)
                    }
                }
            }
        }
    }

    /// A world's banner: its number, name and progress, or the unlock button for a paid world.
    private func worldBanner(_ w: Curriculum.World) -> some View {
        let c = Color(hex: w.color)
        let number = (model.curriculum.worlds(in: w.subject).firstIndex { $0.id == w.id } ?? 0) + 1
        let nodes = w.units.flatMap(\.nodes)
        let done = nodes.filter { model.progress.nodes[$0.id]?.completed == true }.count
        let locked = !model.worldOpen(w)
        return HStack(spacing: 16) {
            ZStack {
                Circle().fill(LinearGradient(colors: [c.mix(with: .white, by: 0.2), c], startPoint: .top, endPoint: .bottom)).frame(width: 56, height: 56)
                Text("\(number)").titleFont(26).foregroundStyle(.black.opacity(0.8))
            }
            VStack(alignment: .leading, spacing: 3) {
                Text("WORLD \(number)").font(.caption.weight(.black)).tracking(1.5).foregroundStyle(c)
                Text(w.title).titleFont(26).foregroundStyle(.white)
                Text(locked ? (w.free ? "\(w.subtitle) · your free world is in \(model.freeCourse?.title ?? "another course")" : "\(w.subtitle) · part of the full game") : "\(w.subtitle) · \(done) of \(nodes.count) done")
                    .font(.subheadline.weight(.semibold)).foregroundStyle(Theme.dim)
            }
            Spacer(minLength: 8)
            if locked {
                Button { model.storeMessage = nil; Task { await model.buyEverything() } } label: {
                    Label("Unlock", systemImage: "lock.open.fill").font(.headline.weight(.heavy)).foregroundStyle(.black)
                        .padding(.horizontal, 16).padding(.vertical, 10)
                        .background(LinearGradient(colors: [Color(hex: "#ffe066"), Theme.accent], startPoint: .top, endPoint: .bottom), in: Capsule())
                }
                .buttonStyle(PressableStyle()).accessibilityIdentifier("path.unlock")
            } else {
                ProgressRing(done: done, total: nodes.count).frame(width: 54, height: 54)
            }
        }
        .padding(16)
        .background(LinearGradient(colors: [c.opacity(0.32), c.opacity(0.08)], startPoint: .leading, endPoint: .trailing), in: RoundedRectangle(cornerRadius: 22))
        .overlay(RoundedRectangle(cornerRadius: 22).stroke(c.opacity(0.45), lineWidth: 1.5))
        .padding(.horizontal)
        .frame(maxWidth: 620)
        .accessibilityElement(children: .combine)
    }

    /// The trail's sideways wiggle, node by node.
    static let wiggle: [CGFloat] = [0, 60, 80, 40, -20, -70, -50]

    private func tap(_ n: Curriculum.Node) {
        switch model.state(of: n) {
        case .open, .done: model.open(n.kind == .lesson ? .lesson(n.id) : .race(n.id))
        case .needsPurchase: model.storeMessage = nil; model.open(.unlock)
        case .locked: Haptics.tap()
        }
    }
}

struct NodeBubble: View {
    let node: Curriculum.Node
    let state: ProgressEngine.NodeState
    let color: Color
    let isNext: Bool
    /// The last race of the world: a crown instead of the flag.
    var isBoss = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        VStack(spacing: 6) {
            if isNext { NextTag() }
            ZStack {
                // a chunky coin: darker rim below, gradient face, a shine on top
                Circle().fill(rim).frame(width: 78, height: 78).offset(y: 5)
                Circle().fill(fill).frame(width: 78, height: 78)
                Ellipse().fill(.white.opacity(lit ? 0.28 : 0.06)).frame(width: 48, height: 20).offset(y: -22)
                if !lit { Circle().stroke(color.opacity(0.35), lineWidth: 2).frame(width: 78, height: 78) }
                Image(systemName: icon).font(.system(size: 30, weight: .bold)).foregroundStyle(state == .locked || state == .needsPurchase ? .white.opacity(0.5) : .black)
                if isNext {
                    Circle().stroke(Theme.accent, lineWidth: 4).frame(width: 92, height: 92)
                    // a ring that keeps spreading out: "play me". Driven by the clock rather than a
                    // repeating animation, which also replays layout moves (the ring used to drift
                    // off the node when the map scrolled it into view).
                    if !reduceMotion {
                        TimelineView(.animation(minimumInterval: 1.0 / 30)) { tl in
                            let f = tl.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1.6) / 1.6
                            let e = 1 - (1 - f) * (1 - f)
                            Circle().stroke(Theme.accent, lineWidth: 3).frame(width: 92, height: 92)
                                .scaleEffect(1 + 0.45 * e).opacity(0.8 * (1 - e))
                        }
                        .allowsHitTesting(false)
                    }
                }
            }
            Text(node.title).font(.caption.weight(.bold)).multilineTextAlignment(.center).frame(width: 130)
                .foregroundStyle(state == .locked ? Theme.dim : .white)
                .padding(.horizontal, 6).padding(.vertical, 2)
                .background(.black.opacity(0.35), in: Capsule())
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(node.kind == .race ? (isBoss ? "Boss race" : "Race") : "Lesson"): \(node.title), \(stateText)")
        .accessibilityAddTraits(.isButton)
        .accessibilityIdentifier("path.node.\(node.id)")
    }

    private var lit: Bool { state == .done || state == .open }
    private var base: Color {
        switch state { case .done: return Theme.good; case .open: return color; case .locked, .needsPurchase: return Theme.cardHi }
    }
    private var fill: LinearGradient {
        LinearGradient(colors: [base.mix(with: .white, by: lit ? 0.25 : 0.05), base], startPoint: .top, endPoint: .bottom)
    }
    private var rim: Color { base.mix(with: .black, by: 0.4) }
    private var icon: String {
        switch state {
        case .needsPurchase: return "lock.fill"
        case .done: return node.kind == .race ? "trophy.fill" : "checkmark"
        default: return node.kind == .race ? (isBoss ? "crown.fill" : "flag.checkered") : "star.fill"
        }
    }
    private var stateText: String {
        switch state { case .done: "done"; case .open: "ready"; case .locked: "locked"; case .needsPurchase: "needs the unlock" }
    }
}

/// A little stretch of road between two path nodes: asphalt with a dashed centre line, kerbed in
/// gold once the earlier node is done.
struct PathConnector: View {
    let from: CGFloat, to: CGFloat, done: Bool
    var body: some View {
        Canvas { ctx, size in
            var p = Path()
            p.move(to: CGPoint(x: size.width / 2 + from, y: 0))
            p.addCurve(to: CGPoint(x: size.width / 2 + to, y: size.height),
                       control1: CGPoint(x: size.width / 2 + from, y: size.height * 0.6),
                       control2: CGPoint(x: size.width / 2 + to, y: size.height * 0.4))
            let kerb: Color = done ? Theme.accent : .white.opacity(0.12)
            ctx.stroke(p, with: .color(kerb), style: StrokeStyle(lineWidth: 18, lineCap: .round))
            ctx.stroke(p, with: .color(Color(hex: done ? "#2a2f3f" : "#1a2033")), style: StrokeStyle(lineWidth: 13, lineCap: .round))
            ctx.stroke(p, with: .color(done ? .white.opacity(0.85) : .white.opacity(0.18)), style: StrokeStyle(lineWidth: 2, lineCap: .round, dash: [6, 6]))
        }
        .frame(height: 34)
        .accessibilityHidden(true)
    }
}

/// "Next" above the node to play, bobbing gently so it's easy to spot.
struct NextTag: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        // clock-driven for the same reason as the node's ring
        TimelineView(.animation(minimumInterval: 1.0 / 30, paused: reduceMotion)) { tl in
            let bob = reduceMotion ? 0 : sin(tl.date.timeIntervalSinceReferenceDate * .pi / 0.7) * 3 - 1
            Text("NEXT").font(.caption.weight(.black)).tracking(1.2).foregroundStyle(.black)
                .padding(.horizontal, 10).padding(.vertical, 4)
                .background(Theme.accent, in: Capsule())
                .shadow(color: Theme.accent.opacity(0.5), radius: 6)
                .offset(y: bob)
        }
        .fixedSize()
        .accessibilityHidden(true)
    }
}

/// The playground's closing card: what the judge just saw and what the full app adds.
/// A ring that fills as a course is completed, with the count in the middle.
struct ProgressRing: View {
    let done: Int, total: Int
    var body: some View {
        let f = total == 0 ? 0 : Double(done) / Double(total)
        ZStack {
            Circle().stroke(.black.opacity(0.25), lineWidth: 7)
            Circle().trim(from: 0, to: f).stroke(.white, style: StrokeStyle(lineWidth: 7, lineCap: .round)).rotationEffect(.degrees(-90))
            VStack(spacing: -2) {
                Text("\(done)").font(.system(size: 18, weight: .black, design: .rounded))
                Text("of \(total)").font(.system(size: 10, weight: .bold, design: .rounded)).opacity(0.85)
            }
        }
        .accessibilityHidden(true)
    }
}
