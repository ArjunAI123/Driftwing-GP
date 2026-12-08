import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The Swift Student Challenge edition's front door: a guided three-minute path through the app's
/// best moments, one obvious button at a time, then an invitation to explore everything.
///
///  1. Race and measure: the "What is speed?" lesson (cards, a 20-second sprint the car drives
///     itself, the measured results and one question about it).
///  2. Jump on the Moon: the Lab's ledge-jump experiment with gravity at 1.6 m/s².
///  3. One question about a jump, with "Watch it worked out".
///  Then the outro, with "Explore everything" opening the full app.
public struct ChallengeRoot: View {
    @Environment(AppModel.self) private var model
    @StateObject private var exploring = Local(false)
    public init() {}

    public var body: some View {
        if exploring.value {
            RootView()
        } else {
            @Bindable var m = model
            NavigationStack(path: $m.path) {
                ChallengeHome { exploring.value = true }
                    .appDestinations()
            }
            .preferredColorScheme(.dark)
            .tint(Theme.accent)
            #if os(iOS)
            .statusBarHidden(true)
            .persistentSystemOverlays(.hidden)
            #endif
            .modifier(LargeScreenReader())
        }
    }
}

struct ChallengeHome: View {
    static let lessonID = "w1-speed"
    static let questionID = "w2-projectile-3"

    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    @Environment(\.verticalSizeClass) private var vClass
    let onExplore: () -> Void

    enum Step: Int { case intro, lesson, experiment, question, outro }
    @StateObject private var step = Local(Step.intro)
    @StateObject private var attempt = Local<QuestionAttempt?>(nil)
    @StateObject private var watching = Local(false)

    var body: some View {
        Group {
            switch step.value {
            case .intro: intro
            case .lesson: nextUp(number: 1, title: "Race and measure", icon: "speedometer",
                                  text: "Learn what speed is, then watch the car sprint down the Drag Strip. The game measures it, and you work out its speed.",
                                  button: "Start the lesson", id: "challenge.lesson") { model.open(.lesson(Self.lessonID)) }
            case .experiment: nextUp(number: 2, title: "Jump on the Moon", icon: "moon.stars.fill",
                                      text: "You measured speed. Now predict how far a car flies off a ledge when gravity is weak, and run the experiment.",
                                      button: "Open the experiment", id: "challenge.experiment") { model.open(.challengeExperiment) }
            case .question: question
            case .outro: outro
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AppBackdrop()).foregroundStyle(.white)
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
        // back from a lesson or the experiment: move on once it's done
        .onChange(of: model.path.isEmpty) { _, empty in if empty { advance() } }
        .onAppear {
            // UI tests and screenshots can open a later step: "-uitest -uitest-challenge-step question|outro"
            let args = ProcessInfo.processInfo.arguments
            guard model.isUITest, let k = args.firstIndex(of: "-uitest-challenge-step"), k + 1 < args.count, step.value == .intro else { return }
            switch args[k + 1] {
            case "question": startQuestion(); step.value = .question
            case "outro":
                model.challengeLog.jumps = [.init(gravity: 1.6, guess: 60, measured: 70.71), .init(gravity: 9.8, guess: 60, measured: 28.57)]
                model.challengeLog.questionTries = 1
                step.value = .outro
            default: break
            }
        }
    }

    private func advance() {
        switch step.value {
        case .lesson where model.progress.nodes[Self.lessonID]?.completed == true:
            withAnimation { step.value = .experiment }
        case .experiment where (model.progress.experimentsRun ?? 0) > 0:
            startQuestion()
            withAnimation { step.value = .question }
        default: break
        }
    }

    // MARK: intro

    private var intro: some View {
        CenteredScroll {
            VStack(spacing: vClass == .compact ? 12 : 20) {
                Text("Formula Labs Education").titleFont(large ? 60 : 38)
                    .foregroundStyle(LinearGradient(colors: [Color(hex: "#ffe066"), Theme.accent, Color(hex: "#ff9f1a")], startPoint: .top, endPoint: .bottom))
                    .minimumScaleFactor(0.6).multilineTextAlignment(.center)
                Text("Can you predict what a racing car will do?").font(large ? .title.weight(.bold) : .title2.weight(.bold)).multilineTextAlignment(.center)
                    .accessibilityIdentifier("challenge.hook")
                HStack(alignment: .top, spacing: 12) {
                    pill("1", "speedometer", "Race and measure speed")
                    pill("2", "moon.stars.fill", "Predict a jump on the Moon")
                    pill("3", "checkmark.circle.fill", "Answer one question")
                }
                .frame(maxWidth: 720)
                Text(MotionSource.isAvailable ? "Tilt to steer. The car speeds up and brakes by itself, and steering help is on."
                                              : "Hold the left or right side of the screen to steer. The car speeds up and brakes by itself.")
                    .font(.headline).foregroundStyle(Theme.dim).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                BigButton(title: "Start (about 3 minutes)", systemImage: "flag.checkered", id: "challenge.start") {
                    model.update {
                        $0.onboarded = true
                        if !MotionSource.isAvailable && $0.controls.mode == .tilt { $0.controls.mode = .touch }
                        if $0.controls.steeringAssist == 0 { $0.controls.steeringAssist = 0.5 }
                    }
                    step.value = .lesson
                    model.open(.lesson(Self.lessonID))
                }
                .frame(maxWidth: 420)
            }
            .padding(24)
        }
    }

    private func pill(_ n: String, _ icon: String, _ text: String) -> some View {
        VStack(spacing: 6) {
            Image(systemName: icon).font(.title2).foregroundStyle(Theme.accent)
            Text(text).font(.subheadline.weight(.bold)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
        }
        .padding(12).frame(maxWidth: .infinity, minHeight: 90)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 16))
        .accessibilityElement(children: .combine).accessibilityLabel("Step \(n): \(text)")
    }

    // MARK: between steps

    private func nextUp(number: Int, title: String, icon: String, text: String, button: String, id: String, action: @escaping () -> Void) -> some View {
        CenteredScroll {
            VStack(spacing: 16) {
                ChallengeProgress(current: number).frame(maxWidth: 520)
                Label(title, systemImage: icon).titleFont(large ? 44 : 30)
                Text(text).font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).frame(maxWidth: 620)
                BigButton(title: button, systemImage: "arrow.right", id: id, action: action).frame(maxWidth: 420)
            }
            .padding(24)
        }
    }

    // MARK: the question

    private func startQuestion() {
        guard let q = model.engine.question(Self.questionID) else { return }
        attempt.value = QuestionAttempt(question: q, fallbackHint: "distance = speed × airtime", seed: UInt64(Date().timeIntervalSince1970))
    }

    private var question: some View {
        VStack(spacing: 14) {
            ChallengeProgress(current: 3).frame(maxWidth: 640)
            ScrollView {
                VStack(spacing: 16) {
                    if let a = attempt.value {
                        QuestionView(attempt: a) { c, n, b in
                            guard var at = attempt.value else { return }
                            let r = at.submit(choice: c, number: n, bool: b)
                            attempt.value = at
                            Feedback.play(r == .correct ? .correct : .wrong)
                        }
                        .id(a.question.id)
                        if a.isSolved {
                            Button { watching.value = true } label: {
                                Label("Watch it worked out", systemImage: "play.rectangle.fill").font(.headline)
                                    .padding(.horizontal, 14).padding(.vertical, 9).background(Theme.sky.opacity(0.22), in: Capsule())
                            }
                            .foregroundStyle(Theme.sky).accessibilityIdentifier("challenge.watch")
                        }
                        AttemptFooter(attempt: a, onContinue: {
                            model.challengeLog.questionTries = a.tries
                            withAnimation { step.value = .outro }
                        }, onNewVersion: {
                            guard var at = attempt.value else { return }
                            at.nextVersion(); attempt.value = at; Feedback.play(.newVersion)
                        })
                    }
                }
                .frame(maxWidth: 640).frame(maxWidth: .infinity)
            }
        }
        .padding(20)
        .sheet(isPresented: $watching.value) {
            if let a = attempt.value { WorkedExampleView(question: a.question, hint: a.hint, concept: "projectile") }
        }
    }

    // MARK: outro

    private var outro: some View {
        CenteredScroll {
            // on a sideways phone everything, buttons included, fits without scrolling
            let short = vClass == .compact
            VStack(spacing: short ? 10 : 16) {
                if !short { ChallengeProgress(current: 4).frame(maxWidth: 520) }
                Text("That's the Challenge!").titleFont(large ? 48 : short ? 26 : 32).accessibilityIdentifier("challenge.done")
                yourResults(short: short)
                Text("Every number you measured came from the same physics that drives the car: speed from distance and time, and a jump that falls under gravity while it flies forward.")
                    .font(short ? .headline.weight(.regular) : .title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).frame(maxWidth: 680)
                HStack(spacing: 10) {
                    stat("\(model.curriculum.lessons.count)", "lessons")
                    stat("\(model.curriculum.subjects.count)", "courses")
                    stat("\(Courses.all.filter { !$0.practice }.count)", "race tracks")
                    stat("\(Experiment.all.count)", "experiments")
                }
                if !short {
                Text("The full app also has boss races, a Formula Book with sliders, daily puzzles, practice that adapts to each child, and a parent dashboard.")
                    .font(short ? .subheadline.weight(.semibold) : .headline).foregroundStyle(Theme.dim).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).frame(maxWidth: 680)
                }
                HStack(spacing: 12) {
                    BigButton(title: "Explore everything", systemImage: "map.fill", id: "challenge.explore") {
                        model.update { $0.onboarded = true }
                        onExplore()
                    }
                    BigButton(title: "Start over", systemImage: "arrow.counterclockwise", color: Theme.sky, id: "challenge.restart") {
                        attempt.value = nil; step.value = .intro; model.challengeLog = ChallengeLog()
                        model.update { $0.nodes[Self.lessonID] = nil; $0.experimentsRun = nil }
                    }
                }
                .frame(maxWidth: 620)
            }
            .padding(short ? 14 : 24)
        }
    }

    /// What this player did: their speed lesson, their Moon (and Earth) jump against their guess,
    /// and the question.
    private func yourResults(short: Bool) -> some View {
        let log = model.challengeLog
        let moon = log.jumps.first { $0.gravity < 2 }, earth = log.jumps.last { $0.gravity > 9 }
        var rows: [(String, String)] = []
        if let n = model.progress.nodes[Self.lessonID], n.completed {
            rows.append(("speedometer", "Measured the sprint and worked out its speed (\(Int((n.bestScore * 100).rounded()))% on the check)"))
        }
        if let m = moon {
            let off = abs(m.guess - m.measured) / max(m.measured, 1e-9)
            rows.append(("moon.stars.fill", "Moon jump: you guessed \(Expr.format(m.guess)) m, it flew \(Expr.format(m.measured)) m"
                         + (off <= 0.1 ? ", a great prediction" : off <= 0.25 ? ", close" : "")))
        }
        if let e = earth, let m = moon {
            rows.append(("globe.europe.africa.fill", "Same jump on Earth: \(Expr.format(e.measured)) m, \(String(format: "%.1f", m.measured / max(e.measured, 1e-9)))× shorter"))
        }
        if let t = log.questionTries {
            rows.append(("checkmark.circle.fill", t <= 1 ? "Jump question: right first time" : "Jump question: solved in \(t) tries"))
        }
        return VStack(alignment: .leading, spacing: short ? 4 : 8) {
            ForEach(rows, id: \.1) { icon, text in
                Label { Text(text).fixedSize(horizontal: false, vertical: true) } icon: { Image(systemName: icon).foregroundStyle(Theme.accent) }
                    .font(short ? .subheadline.weight(.semibold) : .headline)
            }
        }
        .padding(short ? 10 : 14).frame(maxWidth: 620, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 16))
        .accessibilityElement(children: .combine).accessibilityIdentifier("challenge.results")
        .opacity(rows.isEmpty ? 0 : 1)
    }

    private func stat(_ n: String, _ label: String) -> some View {
        VStack(spacing: 2) {
            Text(n).font(.system(.title, design: .rounded).weight(.black)).foregroundStyle(Theme.accent)
            Text(label).font(.caption.weight(.bold)).foregroundStyle(Theme.dim)
        }
        .padding(.horizontal, 14).padding(.vertical, 8).background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
        .accessibilityElement(children: .combine)
    }
}

/// The Challenge's three steps as a bar: done in green, the current one in yellow.
/// `current` 4 means all three are done.
struct ChallengeProgress: View {
    let current: Int
    private let names = ["Race", "Moon jump", "Question"]

    var body: some View {
        HStack(spacing: 8) {
            ForEach(0..<3, id: \.self) { i in
                let done = i + 1 < current, now = i + 1 == current
                VStack(spacing: 4) {
                    Capsule().fill(done ? Theme.good : now ? Theme.accent : Color.white.opacity(0.18)).frame(height: 6)
                    Label(names[i], systemImage: done ? "checkmark.circle.fill" : "\(i + 1).circle")
                        .font(.caption.weight(.heavy)).lineLimit(1).minimumScaleFactor(0.7)
                        .foregroundStyle(done ? Theme.good : now ? Theme.accent : Theme.dim)
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(current > 3 ? "All three steps done" : "Step \(current) of 3: \(names[current - 1])")
        .accessibilityIdentifier("challenge.progress")
    }
}
