import SwiftUI
import Charts
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// A whole lesson, start to finish.
public struct LessonView: View {
    @Environment(AppModel.self) private var model
    let nodeID: String
    @StateObject private var holder = Local<LessonSession?>(nil)

    public init(nodeID: String) { self.nodeID = nodeID }

    public var body: some View {
        Group {
            if let s = holder.value { LessonStepView(session: s) }
            else { ProgressView() }
        }
        .onAppear {
            if holder.value == nil, let n = model.curriculum.node(nodeID) { holder.value = LessonSession(node: n, model: model) }
        }
        .background(Theme.bg.ignoresSafeArea())
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }
}

struct LessonStepView: View {
    @ObservedObject var session: LessonSession
    @Environment(AppModel.self) private var model

    var body: some View {
        // each step slides in from the right
        ZStack {
            step.id(session.step)
                .transition(.asymmetric(insertion: .move(edge: .trailing).combined(with: .opacity), removal: .opacity))
        }
        .animation(.spring(response: 0.42, dampingFraction: 0.86), value: session.step)
        .onChange(of: session.step) { _, _ in Narrator.shared.stop() }
        .onDisappear { Narrator.shared.stop() }
    }

    @ViewBuilder private var step: some View {
        switch session.step {
        case .card(let i):
            LessonFrame(session: session, progress: Double(i + 1) / Double(session.lesson.cards.count + 3)) {
                ConceptCardView(card: session.lesson.cards[i], index: i, count: session.lesson.cards.count,
                                concept: model.curriculum.concept(session.lesson.concept)?.name,
                                diagram: i == 0 ? DiagramKind.forConcept(session.lesson.concept) : nil)
            } footer: {
                ReadingTimerButton(seconds: model.cardReadSeconds ?? session.lesson.cards[i].readingSeconds(importance: session.lesson.importance ?? 2)) { session.next() }
                    .id(i)   // a fresh timer for every card
            }
        case .predict:
            LessonFrame(session: session, progress: 0.4) {
                PredictView(session: session)
            } footer: {
                if let fb = session.feedback {
                    FeedbackFooter(correct: fb.correct, text: fb.text, title: "Try it in the car", systemImage: "car.fill", id: "lesson.continue") { session.continueAfterFeedback() }
                }
            }
        case .choose:
            LessonFrame(session: session, progress: 0.45) {
                ChoiceView(session: session)
            }
        case .race:
            if let rc = session.controller {
                ActivityRaceScreen(session: session, controller: rc)
            }
        case .results:
            LessonFrame(session: session, progress: 0.6) { ResultsView(session: session) } footer: { ResultsActions(session: session) }
        case .question(let i):
            LessonFrame(session: session, progress: 0.6 + 0.4 * Double(i) / Double(session.questions.count)) {
                if let a = session.attempt {
                    QuestionView(attempt: a) { c, n, b in session.answer(choice: c, number: n, bool: b) }
                        .id(a.question.id)   // a new version starts with a clean answer box
                }
            } footer: {
                if let a = session.attempt {
                    AttemptFooter(attempt: a, onContinue: { session.continueAfterFeedback() }, onNewVersion: { session.tryNewVersion() })
                }
            }
        case .outOfHearts:
            OutOfHeartsView(concept: session.lesson.concept) { session.resumeQuestions() }
        case .summary:
            SummaryView(session: session)
        }
    }
}

/// Lesson chrome: close button, progress bar and hearts, with the content in a readable column and
/// an optional footer (the main button) pinned below it, so it's always on screen.
struct LessonFrame<Content: View, Footer: View>: View {
    @ObservedObject var session: LessonSession
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    let progress: Double
    @ViewBuilder let content: Content
    @ViewBuilder let footer: Footer

    init(session: LessonSession, progress: Double, @ViewBuilder content: () -> Content, @ViewBuilder footer: () -> Footer) {
        self.session = session; self.progress = progress; self.content = content(); self.footer = footer()
    }

    var body: some View {
        VStack(spacing: 14) {
            HStack(spacing: 14) {
                Button { model.popToPath() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Leave lesson").accessibilityIdentifier("lesson.close")
                ProgressBar(value: progress)
                Label("\(model.hearts)", systemImage: "heart.fill").foregroundStyle(Theme.bad).font(.headline.weight(.heavy))
                    .accessibilityLabel("\(model.hearts) hearts")
            }
            .foregroundStyle(.white)
            CenteredScroll {
                VStack(spacing: 22) { content }.frame(maxWidth: large ? 780 : 640).padding(.vertical, 8).padding(.bottom, 18)
            }
            // content fades out at the edges instead of being cut off, a hint that there's more
            .mask {
                VStack(spacing: 0) {
                    LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom).frame(height: 10)
                    Rectangle()
                    LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom).frame(height: 30)
                }
            }
            footer.frame(maxWidth: large ? 780 : 640)
        }
        .padding(.horizontal, 20).padding(.vertical, 14)
        .background(AppBackdrop(subjectID: model.curriculum.world(of: session.node.id)?.subject))
        .environment(\.courseTint, model.curriculum.subject(of: session.node.id)?.colors ?? CourseTintKey.defaultValue)
        .foregroundStyle(.white)
    }
}

extension LessonFrame where Footer == EmptyView {
    init(session: LessonSession, progress: Double, @ViewBuilder content: () -> Content) {
        self.init(session: session, progress: progress, content: content, footer: { EmptyView() })
    }
}

struct ProgressBar: View {
    let value: Double
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(.white.opacity(0.15))
                Capsule().fill(LinearGradient(colors: [Theme.good.mix(with: .white, by: 0.25), Theme.good], startPoint: .top, endPoint: .bottom))
                    .overlay(alignment: .top) { Capsule().fill(.white.opacity(0.35)).frame(height: 4).padding(.horizontal, 6).padding(.top, 3) }
                    .shadow(color: Theme.good.opacity(0.5), radius: 6)
                    .frame(width: max(14, g.size.width * min(1, value)))
                    .animation(.spring(response: 0.5, dampingFraction: 0.8), value: value)
            }
        }
        .frame(height: 14)
        // the bar is thin, but VoiceOver gets a comfortable 44 pt target
        .frame(minHeight: 44).contentShape(Rectangle())
        .accessibilityElement().accessibilityLabel("Lesson progress").accessibilityValue("\(Int(value * 100)) percent")
    }
}

/// A written lesson card: a course-coloured header, the text, and boxes for the formula, a worked
/// example, a Planet Apex fact and any note about the game's physics.
struct ConceptCardView: View {
    let card: Curriculum.Card
    var index = 0, count = 1
    var concept: String?
    var diagram: DiagramKind?
    /// Phones in landscape are short: tighter text there.
    @Environment(\.verticalSizeClass) private var vClass
    @Environment(\.courseTint) private var tint

    var body: some View {
        let short = vClass == .compact
        VStack(alignment: .leading, spacing: short ? 10 : 14) {
            HStack(spacing: 8) {
                if let concept { Text(concept.uppercased()).font(.caption.weight(.black)).tracking(1.2) }
                Spacer()
                ReadAloudButton(text: spokenText, id: "card.readAloud")
                HStack(spacing: 5) {
                    ForEach(0..<count, id: \.self) { k in
                        Capsule().fill(.white.opacity(k == index ? 1 : 0.35)).frame(width: k == index ? 18 : 7, height: 7)
                    }
                }
                .accessibilityLabel("Card \(index + 1) of \(count)")
            }
            .foregroundStyle(.white.opacity(0.9))
            Text(card.title).titleFont(short ? 24 : 30).accessibilityAddTraits(.isHeader)
            // on tall screens the picture leads; on a sideways phone it follows the text so the words show first
            if !short, let d = diagram { ConceptDiagram(kind: d, tint: tint) }
            ForEach(card.body, id: \.self) { Text($0).font(short ? .body : .title3).lineSpacing(2).fixedSize(horizontal: false, vertical: true) }
            if short, let d = diagram { ConceptDiagram(kind: d, tint: tint, height: 90) }
            if let f = card.formula {
                VStack(spacing: 4) {
                    Text("FORMULA").font(.caption2.weight(.black)).tracking(1.5).foregroundStyle(tint[0].opacity(0.9))
                    Text(f).font(.system(short ? .title3 : .title2, design: .monospaced).weight(.bold)).foregroundStyle(.white)
                        .multilineTextAlignment(.center).minimumScaleFactor(0.7)
                }
                .frame(maxWidth: .infinity).padding(.vertical, short ? 10 : 14).padding(.horizontal)
                .background(.black.opacity(0.28), in: RoundedRectangle(cornerRadius: 16))
                .overlay(RoundedRectangle(cornerRadius: 16).stroke(LinearGradient(colors: tint, startPoint: .leading, endPoint: .trailing), lineWidth: 2))
                .accessibilityElement(children: .ignore).accessibilityLabel("Formula: \(f)")
            }
            if let e = card.example {
                box(icon: "pencil.and.list.clipboard", title: "Worked example", text: e, color: .white)
            }
            if let fact = card.fact {
                box(icon: "sparkles", title: "Planet Apex fact", text: fact, color: Theme.sky)
            }
            if let l = card.label {
                box(icon: "gamecontroller.fill", title: "In the game", text: l, color: .orange)
            }
        }
        .padding(short ? 16 : 22)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background {
            ZStack {
                RoundedRectangle(cornerRadius: 22).fill(Theme.card.opacity(0.94))
                // the course colours glowing down from the top edge, fading out smoothly
                RoundedRectangle(cornerRadius: 22).fill(LinearGradient(
                    stops: [.init(color: tint[0].opacity(0.5), location: 0), .init(color: tint[1].opacity(0.18), location: 0.12), .init(color: .clear, location: 0.3)],
                    startPoint: .top, endPoint: .bottom))
            }
        }
        .overlay(RoundedRectangle(cornerRadius: 22).stroke(.white.opacity(0.08), lineWidth: 1))
        .shadow(color: .black.opacity(0.35), radius: 16, y: 8)
    }

    /// Everything on the card, in reading order, for the read-aloud button.
    private var spokenText: String {
        var parts = [card.title] + card.body
        if let f = card.formula { parts.append("The formula: \(f).") }
        if let e = card.example { parts.append("Worked example: \(e).") }
        if let fact = card.fact { parts.append("Planet Apex fact: \(fact)") }
        if let l = card.label { parts.append("In the game: \(l)") }
        return parts.joined(separator: " ")
    }

    private func box(icon: String, title: String, text: String, color: Color) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: icon).font(.headline).frame(width: 22)
            VStack(alignment: .leading, spacing: 2) {
                Text(title.uppercased()).font(.caption2.weight(.black)).tracking(1.2).opacity(0.8)
                Text(text).font(.callout.weight(.semibold)).fixedSize(horizontal: false, vertical: true)
            }
        }
        .foregroundStyle(color)
        .padding(12).frame(maxWidth: .infinity, alignment: .leading)
        .background(color.opacity(0.1), in: RoundedRectangle(cornerRadius: 14))
        .accessibilityElement(children: .combine)
    }
}

/// Predict a number before the experiment (no hearts at stake).
struct PredictView: View {
    @ObservedObject var session: LessonSession
    @StateObject private var text = Local("")
    var body: some View {
        let q = session.spec.predict!
        VStack(spacing: 18) {
            Label(q.value == nil ? "Predict before you drive" : "Work it out before you drive", systemImage: "wand.and.stars")
                .font(.headline.weight(.heavy)).foregroundStyle(Theme.accent)
            Text(q.prompt).font(.title2.weight(.bold)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
            NumberField(text: $text.value, unit: q.unit, submitTitle: q.value == nil ? "Lock in" : "Check") {
                if let v = parseNumber(text.value), session.feedback == nil { _ = session.answerPrediction(q, number: v) }
            }
            .disabled(session.feedback != nil)
            if session.feedback == nil {
                BigButton(title: q.value == nil ? "Lock in my guess" : "Check", systemImage: q.value == nil ? "lock.fill" : nil, id: "question.submit") {
                    if let v = parseNumber(text.value) { _ = session.answerPrediction(q, number: v) }
                }
                .disabled(parseNumber(text.value) == nil)
            }
        }
    }
}

/// Pick the activity's number: a km/h cruise speed, a launch speed, or where the brakes come on.
struct ChoiceView: View {
    @ObservedObject var session: LessonSession
    @StateObject private var text = Local("")
    var body: some View {
        let s = session.spec, r = s.choiceRange ?? [0, 100]
        VStack(spacing: 18) {
            Text(s.title).titleFont()
            Text(s.briefing).font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
            if s.kind == .cruiseConvert || s.kind == .timedRun {
                // type the number you worked out: the car uses exactly that
                NumberField(text: $text.value, unit: s.kind == .timedRun ? "m/s" : "km/h", submitTitle: "Go") {
                    if let n = parseNumber(text.value), n >= r[0] && n <= r[1] { session.choice = n; session.next() }
                }
                    .onChange(of: text.value) { _, v in if let n = parseNumber(v) { session.choice = n } }
                BigButton(title: s.kind == .timedRun ? "Set my speed" : "Set cruise control", systemImage: "speedometer", id: "activity.go") { session.next() }
                    .disabled(parseNumber(text.value).map { $0 >= r[0] && $0 <= r[1] } != true)
                Text("Between \(Int(r[0])) and \(Int(r[1])) \(s.kind == .timedRun ? "m/s" : "km/h")").font(.caption).foregroundStyle(Theme.dim)
            } else {
                let metres = s.kind == .stopInBox
                Text(metres ? "\(Int(session.choice)) m" : "\(Int(session.choice)) m/s").font(.system(size: 54, weight: .black, design: .rounded)).monospacedDigit()
                    .accessibilityIdentifier("choice.value")
                Slider(value: $session.choice, in: r[0]...r[1], step: 1) { Text(metres ? "Brakes on, metres before the box" : "Speed") }
                    .tint(Theme.accent).accessibilityIdentifier("choice.slider")
                Text(metres ? "before the box centre, the brakes come on" : "\(Int(Units.kmh(session.choice))) km/h").foregroundStyle(Theme.dim)
                BigButton(title: "Go!", systemImage: "flag.checkered", id: "activity.go") { session.next() }
            }
        }
    }
}

/// The activity's race, with its briefing over the top until the countdown ends.
struct ActivityRaceScreen: View {
    @ObservedObject var session: LessonSession
    @Environment(AppModel.self) private var model
    let controller: RaceController

    var body: some View {
        ZStack {
            RaceView(controller: controller, car: model.car, color: model.progress.carColor) { session.paused = true }
            if controller.phase == .countdown {
                VStack(spacing: 6) {
                    Text(session.spec.title).titleFont(26)
                    Text(session.spec.goal).font(.headline)
                    if let l = session.spec.label { Text(l).font(.caption.weight(.semibold)).foregroundStyle(.orange) }
                }
                .padding(18).background(.black.opacity(0.6), in: RoundedRectangle(cornerRadius: 18)).foregroundStyle(.white)
                .offset(y: -90)
            }
            if session.paused {
                PauseMenu(onResume: { session.paused = false; session.controller?.recenter() }, onRestart: { session.retry() }, onQuit: { model.popToPath() })
            }
        }
        .onChange(of: controller.phase) { _, p in
            if p == .finished {
                // let the finish breathe for a moment before the results
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { session.raceEnded() }
            }
        }
    }
}

struct PauseMenu: View {
    var onResume: () -> Void, onRestart: () -> Void, onQuit: () -> Void
    var body: some View {
        VStack(spacing: 14) {
            Text("Paused").titleFont()
            BigButton(title: "Resume", systemImage: "play.fill", id: "pause.resume", action: onResume)
            BigButton(title: "Restart", systemImage: "arrow.counterclockwise", color: Theme.sky, id: "pause.restart", action: onRestart)
            BigButton(title: "Quit", systemImage: "xmark", color: .white, id: "pause.quit", action: onQuit)
        }
        .padding(30).frame(maxWidth: 460).background(Theme.card, in: RoundedRectangle(cornerRadius: 24)).foregroundStyle(.white)
    }
}

/// What the car measured, with a graph, then pass (continue to the check) or fail (try again).
struct ResultsView: View {
    @ObservedObject var session: LessonSession

    var body: some View {
        let passed = session.status == .passed
        VStack(spacing: 16) {
            HStack(spacing: 10) {
                Image(systemName: passed ? "checkmark.seal.fill" : "arrow.counterclockwise.circle.fill").font(.system(size: 34))
                Text(passed ? "Activity complete!" : "Not this time").titleFont()
                    .accessibilityIdentifier("results.title")
            }
            .foregroundStyle(passed ? Theme.good : Theme.accent)
            if case .failed(let why) = session.status { Text(why).font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true) }
            // the prediction first: it's the moment of truth
            if let p = session.predictionCheck { PredictionResult(check: p) }
            // each measurement in its own row, like a lab notebook
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array((session.outcome?.lines ?? []).enumerated()), id: \.offset) { k, line in
                    HStack(alignment: .top, spacing: 10) {
                        let look = MeasurementIcon.for(line)
                        Image(systemName: look.icon).font(.subheadline.weight(.bold)).foregroundStyle(.black)
                            .frame(width: 30, height: 30).background(look.color, in: RoundedRectangle(cornerRadius: 8))
                        Text(line).font(.headline).fixedSize(horizontal: false, vertical: true).padding(.top, 4)
                        Spacer(minLength: 0)
                    }
                    .padding(.vertical, 10).padding(.horizontal, 14)
                    if k + 1 < (session.outcome?.lines.count ?? 0) { Divider().overlay(.white.opacity(0.1)) }
                }
                if session.outcome?.bonus == true {
                    Label("Bonus: you found a low speed that works!", systemImage: "star.fill").foregroundStyle(Theme.accent).font(.headline)
                        .padding(14)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(.white.opacity(0.08), lineWidth: 1))
            if let tel = session.telemetry, tel.samples.count > 2 {
                TelemetryChart(telemetry: tel, graph: session.spec.graph ?? .speed, flights: session.flights)
                    .frame(height: 220).padding().background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 18))
            }
            if let l = session.spec.label { Label(l, systemImage: "gamecontroller.fill").font(.callout).foregroundStyle(.orange) }
        }
    }
}

/// A picture for each line of a lab-notebook result, from what it measures.
enum MeasurementIcon {
    static func `for`(_ line: String) -> (icon: String, color: Color) {
        let l = line.lowercased()
        if l.contains("average") || l.contains("top speed") || l.contains("speed") { return ("speedometer", Theme.accent) }
        if l.contains("time") || l.contains("second") { return ("stopwatch.fill", Theme.sky) }
        if l.contains("height") || l.contains("air") || l.contains("jump") || l.contains("flew") { return ("arrow.up.right", Color(hex: "#b388ff")) }
        if l.contains("distance") || l.contains(" m.") || l.contains("metre") { return ("ruler.fill", Theme.good) }
        if l.contains("lap") { return ("flag.checkered", Theme.accent) }
        return ("ruler.fill", Theme.sky)
    }
}

/// The results' buttons, pinned under the scrolling results.
struct ResultsActions: View {
    @ObservedObject var session: LessonSession
    var body: some View {
        let passed = session.status == .passed
        HStack(spacing: 12) {
            BigButton(title: passed ? "Check your understanding" : "Try again", systemImage: passed ? "checkmark.circle" : "arrow.counterclockwise",
                      id: "results.continue") { session.next() }
            if !passed && session.spec.needsChoice {
                Button("Change my number") { session.step = .choose }.font(.headline).foregroundStyle(Theme.sky)
                    .fixedSize()
            }
        }
    }
}

/// Speed–time (optionally with the area shaded), height–time, or airtime bars.
struct TelemetryChart: View {
    let telemetry: Telemetry
    let graph: ActivitySpec.Graph
    let flights: [Flight]

    var body: some View {
        let pts = telemetry.thinned(to: 160)
        switch graph {
        case .flights where !flights.isEmpty:
            Chart(Array(flights.enumerated()), id: \.offset) { k, f in
                BarMark(x: .value("Jump", "Jump \(k + 1)"), y: .value("Airtime (s)", f.airtime)).foregroundStyle(Theme.sky)
                    .annotation { Text(String(format: "%.2f s", f.airtime)).font(.caption.bold()) }
            }
            .chartYAxisLabel("airtime (s)")
            .accessibilityLabel("Airtime of each jump")
        case .height:
            Chart(pts, id: \.t) { s in
                LineMark(x: .value("Time (s)", s.t), y: .value("Height (m)", s.h)).foregroundStyle(Theme.good)
                LineMark(x: .value("Time (s)", s.t), y: .value("Speed (m/s)", s.v), series: .value("", "speed")).foregroundStyle(Theme.accent)
            }
            .chartXAxisLabel("time (s)").chartYAxisLabel("green: height (m) · yellow: speed (m/s)")
        default:
            Chart(pts, id: \.t) { s in
                if graph == .area {
                    AreaMark(x: .value("Time (s)", s.t), y: .value("Speed (m/s)", s.v)).foregroundStyle(Theme.accent.opacity(0.3))
                }
                LineMark(x: .value("Time (s)", s.t), y: .value("Speed (m/s)", s.v)).foregroundStyle(Theme.accent).lineStyle(StrokeStyle(lineWidth: 3))
            }
            .chartXAxisLabel("time (s)").chartYAxisLabel("speed (m/s)")
            .accessibilityLabel("Speed–time graph").accessibilityValue("Top speed \(Int(telemetry.maxSpeed)) metres per second over \(Int(telemetry.duration)) seconds")
        }
    }
}

/// One check question: multiple choice, a typed number, or true/false.
/// One question: the prompt and a way to answer. Wrong choices from earlier tries are crossed out;
/// the right one turns green once solved.
struct QuestionView: View {
    @ScaledMetric(relativeTo: .headline) private var badge: CGFloat = 30
    let attempt: QuestionAttempt
    let onAnswer: (Int?, Double?, Bool?) -> Void
    @StateObject private var text = Local("")
    @Environment(\.verticalSizeClass) private var vClass

    private var question: Curriculum.Question { attempt.question }
    private var locked: Bool { !attempt.canAnswer }
    @Environment(\.courseTint) private var tint

    var body: some View {
        VStack(spacing: 18) {
            VStack(spacing: 8) {
                if attempt.round > 0 {
                    Label("New numbers: try this one", systemImage: "arrow.clockwise").font(.caption.weight(.black))
                        .padding(.horizontal, 10).padding(.vertical, 4).background(Theme.sky.opacity(0.25), in: Capsule()).foregroundStyle(Theme.sky)
                }
                HStack(alignment: .top, spacing: 10) {
                    Text(question.prompt).font(.title2.weight(.bold)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity)
                        .accessibilityIdentifier("question.prompt")
                    ReadAloudButton(text: question.prompt + ((question.choices ?? []).isEmpty ? "" : " Is it: " + (question.choices ?? []).joined(separator: ", or ") + "?"), id: "question.readAloud")
                }
            }
            .padding(.horizontal, 18).padding(.vertical, 14).frame(maxWidth: .infinity)
            .background(Theme.card.opacity(0.97), in: RoundedRectangle(cornerRadius: 20))
            .overlay(RoundedRectangle(cornerRadius: 20).stroke(LinearGradient(colors: tint.map { $0.opacity(0.6) }, startPoint: .leading, endPoint: .trailing), lineWidth: 1.5))
            .modifier(Shake(times: CGFloat(attempt.tries - (attempt.isSolved ? 1 : 0))))
            .animation(.linear(duration: 0.4), value: attempt.tries)
            switch question.type {
            case .choice:
                let cols = vClass == .compact ? 2 : 1
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: cols), spacing: 12) {
                    ForEach(Array((question.choices ?? []).enumerated()), id: \.offset) { k, c in
                        Button { onAnswer(k, nil, nil) } label: {
                            HStack(spacing: 10) {
                                Text(["A", "B", "C", "D", "E"][min(k, 4)]).font(.system(.headline, design: .rounded).weight(.black))
                                    .frame(width: badge, height: badge).background(.white.opacity(0.14), in: Circle())
                                Text(c).font(.title3.weight(.semibold)).multilineTextAlignment(.leading)
                                    .fixedSize(horizontal: false, vertical: true)
                                    .strikethrough(attempt.wrongChoices.contains(k))
                                Spacer(minLength: 0)
                                if let icon = mark(k) { Image(systemName: icon).font(.title3.weight(.bold)) }
                            }
                            .padding(.horizontal, 12)
                            .frame(maxWidth: .infinity, minHeight: cols == 2 ? 50 : 54)
                            .background(tint(k), in: RoundedRectangle(cornerRadius: 16))
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(.white.opacity(0.1), lineWidth: 1))
                        }
                        .buttonStyle(.plain).disabled(locked || attempt.wrongChoices.contains(k)).accessibilityIdentifier("question.choice.\(k)")
                    }
                }
            case .numeric:
                NumberField(text: $text.value, unit: question.unit, submitTitle: "Check") {
                    if let v = parseNumber(text.value), !locked { onAnswer(nil, v, nil) }
                }
                .disabled(locked)
                    // a miss clears the box, ready for the next try
                    .onChange(of: attempt.tries) { _, _ in if case .tryAgain = attempt.phase { text.value = "" } }
                if !locked {
                    BigButton(title: "Check", id: "question.submit") { if let v = parseNumber(text.value) { onAnswer(nil, v, nil) } }
                        .disabled(parseNumber(text.value) == nil)
                }
            case .trueFalse:
                HStack(spacing: 14) {
                    ForEach([true, false], id: \.self) { b in
                        Button { onAnswer(b ? 1 : 0, nil, b) } label: {
                            Label(b ? "True" : "False", systemImage: mark(b ? 1 : 0) ?? (b ? "checkmark.circle" : "xmark.circle"))
                                .font(.title3.weight(.bold)).frame(maxWidth: .infinity, minHeight: 60)
                                .strikethrough(attempt.wrongChoices.contains(b ? 1 : 0))
                                .background(tint(b ? 1 : 0), in: RoundedRectangle(cornerRadius: 16))
                                .overlay(RoundedRectangle(cornerRadius: 16).stroke(.white.opacity(0.1), lineWidth: 1))
                        }
                        .buttonStyle(.plain).disabled(locked || attempt.wrongChoices.contains(b ? 1 : 0)).accessibilityIdentifier(b ? "question.true" : "question.false")
                    }
                }
            }
        }
    }

    private var rightIndex: Int? { question.type == .trueFalse ? ((question.truth ?? false) ? 1 : 0) : question.correct }
    private func mark(_ k: Int) -> String? {
        if attempt.wrongChoices.contains(k) { return "xmark.circle.fill" }
        if attempt.isSolved && k == rightIndex { return "checkmark.circle.fill" }
        return nil
    }

    private func tint(_ k: Int) -> Color {
        if attempt.wrongChoices.contains(k) { return Theme.bad.opacity(0.35) }
        if attempt.isSolved {
            let right = question.type == .trueFalse ? ((question.truth ?? false) ? 1 : 0) : question.correct
            if k == right { return Theme.good.opacity(0.6) }
        }
        return Theme.cardHi
    }
}

/// Under a question: the hint after a miss, the explanation once right, or the worked solution
/// and "Try a new one" after three misses (there's no moving on until a version is solved).
struct AttemptFooter: View {
    let attempt: QuestionAttempt
    let onContinue: () -> Void
    let onNewVersion: () -> Void
    @Environment(\.verticalSizeClass) private var vClass
    @Environment(AppModel.self) private var model
    @StateObject private var watching = Local(false)

    var body: some View {
        switch attempt.phase {
        case .answering:
            EmptyView()
        case .tryAgain(let hint, let left):
            Label {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Not quite. \(left) \(left == 1 ? "try" : "tries") left.").font(.headline)
                    if let s = attempt.slip {
                        Text(s).font(.subheadline.weight(.heavy)).foregroundStyle(.white).accessibilityIdentifier("question.slip")
                    }
                    Text("Hint: \(hint)").font(.subheadline.weight(.semibold))
                }
            } icon: { Image(systemName: "lightbulb.fill") }
            .padding(14).frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.accent.opacity(0.18), in: RoundedRectangle(cornerRadius: 16))
            .foregroundStyle(Theme.accent)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .combine)
            .accessibilityIdentifier("question.hint")
        case .solved(let explanation):
            FeedbackFooter(correct: true, text: (attempt.tries == 1 && attempt.round == 0 ? "Correct! " : "You got it! ") + explanation,
                           title: "Continue", systemImage: "arrow.right", id: "question.continue", action: onContinue)
        case .failed(let solution):
            let banner = Label {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Here's how to solve it").font(.headline)
                    Text(solution).font(.subheadline.weight(.semibold))
                    Button { watching.value = true } label: {
                        Label("Watch it worked out", systemImage: "play.rectangle.fill").font(.subheadline.weight(.heavy))
                            .padding(.horizontal, 12).padding(.vertical, 7).background(Theme.sky.opacity(0.25), in: Capsule())
                    }
                    .buttonStyle(.plain).accessibilityIdentifier("question.watch")
                    Text("Next: the same idea with friendlier numbers.").font(.caption.weight(.bold)).foregroundStyle(.white.opacity(0.85))
                }
            } icon: { Image(systemName: "book.fill") }
            .padding(14).frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.sky.opacity(0.18), in: RoundedRectangle(cornerRadius: 16))
            .foregroundStyle(Theme.sky)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .contain)
            .accessibilityIdentifier("question.solution")
            .sheet(isPresented: $watching.value) {
                WorkedExampleView(question: attempt.question, hint: attempt.hint, concept: model.engine.concept(ofQuestion: ProgressEngine.baseID(attempt.original.id)))
            }
            let button = BigButton(title: "Try a new one", systemImage: "arrow.clockwise", color: Theme.sky, id: "question.newVersion", action: onNewVersion)
            if vClass == .compact {
                HStack(spacing: 12) { banner; button.frame(maxWidth: 240) }
            } else {
                VStack(spacing: 12) { banner; button }
            }
        }
    }
}

/// Right/wrong message and the button to move on, pinned under the lesson so it's never off screen.
/// On a sideways phone they sit side by side to save height.
struct FeedbackFooter: View {
    let correct: Bool, text: String, title: String, systemImage: String, id: String
    let action: () -> Void
    @Environment(\.verticalSizeClass) private var vClass
    var body: some View {
        let button = BigButton(title: title, systemImage: systemImage, color: correct ? Theme.good : Theme.accent, id: id, action: action)
        if vClass == .compact {
            HStack(spacing: 12) { FeedbackBanner(correct: correct, text: text); button.frame(maxWidth: 260) }
        } else {
            VStack(spacing: 12) { FeedbackBanner(correct: correct, text: text); button }
        }
    }
}

/// Continue for a written lesson card, locked until the card has been on screen for `seconds`.
/// While locked it fills up like a progress bar and counts down.
struct ReadingTimerButton: View {
    let seconds: Double
    let action: () -> Void
    @StateObject private var start = Local(Date())

    var body: some View {
        TimelineView(.periodic(from: .now, by: 0.25)) { tl in
            let left = max(0, seconds - tl.date.timeIntervalSince(start.value))
            if left <= 0 {
                BigButton(title: "Continue", systemImage: "arrow.right", id: "lesson.continue", action: action)
            } else {
                let f = 1 - left / max(seconds, 0.001)
                HStack(spacing: 10) {
                    Image(systemName: "book.fill")
                    Text("Keep reading · \(Int(left.rounded(.up))) s")
                        .monospacedDigit()
                }
                .font(.system(.title3, design: .rounded).weight(.heavy))
                .foregroundStyle(.white.opacity(0.9))
                .frame(maxWidth: 420, minHeight: 56)
                .background {
                    GeometryReader { g in
                        ZStack(alignment: .leading) {
                            RoundedRectangle(cornerRadius: 18).fill(Theme.cardHi)
                            RoundedRectangle(cornerRadius: 18).fill(Theme.accent.opacity(0.35))
                                .frame(width: g.size.width * f)
                        }
                    }
                }
                .clipShape(RoundedRectangle(cornerRadius: 18))
                .accessibilityElement(children: .combine)
                .accessibilityLabel("Continue unlocks in \(Int(left.rounded(.up))) seconds")
                .accessibilityIdentifier("lesson.reading")
            }
        }
    }
}

struct FeedbackBanner: View {
    let correct: Bool, text: String
    var body: some View {
        Label(text, systemImage: correct ? "checkmark.circle.fill" : "lightbulb.fill")
            .font(.headline).padding(16).frame(maxWidth: .infinity, alignment: .leading)
            .background((correct ? Theme.good : Theme.accent).opacity(0.18), in: RoundedRectangle(cornerRadius: 16))
            .foregroundStyle(correct ? Theme.good : Theme.accent)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .combine)
            .accessibilityIdentifier("question.feedback")
    }
}

/// Number entry that accepts "37.5", "37,5" and "1,700".
/// The answer box. On a sideways phone the number pad covers most of the screen, so it carries its
/// own bar with the screen's main button (Check, Lock in, Set my speed…), which also hides the pad.
struct NumberField: View {
    @Binding var text: String
    var unit: String?
    var submitTitle = "Done"
    var onSubmit: (() -> Void)?
    @FocusState private var focused: Bool

    var body: some View {
        HStack {
            TextField("Your answer", text: $text)
                .font(.system(.largeTitle, design: .rounded).weight(.bold)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                #if os(iOS)
                .keyboardType(.decimalPad)
                #endif
                .focused($focused)
                .accessibilityIdentifier("question.number")
            if let u = unit { Text(u).font(.title2.weight(.bold)).foregroundStyle(Theme.dim) }
        }
        .padding().background(Theme.cardHi, in: RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.accent.opacity(focused ? 0.8 : 0), lineWidth: 2))
        .toolbar {
            ToolbarItemGroup(placement: .keyboard) {
                if focused {
                    Spacer()
                    Button {
                        focused = false
                        if parseNumber(text) != nil { onSubmit?() }
                    } label: {
                        Text(onSubmit == nil || parseNumber(text) == nil ? "Done" : submitTitle).font(.headline.weight(.heavy))
                    }
                    .accessibilityIdentifier("keyboard.submit")
                }
            }
        }
    }
}

func parseNumber(_ s: String) -> Double? {
    var t = s.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: " ", with: "")
    // "1,700" is a thousands separator; "37,5" is a decimal comma
    if t.contains(","), !t.contains(".") {
        let parts = t.split(separator: ",")
        t = parts.count == 2 && parts[1].count == 3 ? parts.joined() : t.replacingOccurrences(of: ",", with: ".")
    } else { t = t.replacingOccurrences(of: ",", with: "") }
    return Double(t)
}

struct OutOfHeartsView: View {
    @Environment(AppModel.self) private var model
    let concept: String
    var onRefilled: () -> Void
    var body: some View {
        VStack(spacing: 18) {
            Image(systemName: "heart.slash.fill").font(.system(size: 60)).foregroundStyle(Theme.bad)
            Text("Out of hearts").titleFont()
            Text("Hearts come back by themselves, one every 30 minutes. Or do a quick practice round now to refill them all.")
                .font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
            if let t = model.engine.nextHeartIn(model.progress, now: model.now) {
                Text("Next heart in \(Int(t / 60) + 1) min").foregroundStyle(Theme.dim)
            }
            BigButton(title: "Practise to refill", systemImage: "arrow.triangle.2.circlepath", color: Theme.good, id: "hearts.practice") {
                model.open(.review(concept))
            }
            if model.hearts > 0 { BigButton(title: "Keep going", id: "hearts.continue", action: onRefilled) }
            Button("Back to the map") { model.popToPath() }.foregroundStyle(Theme.sky)
        }
        .padding(30).frame(maxWidth: .infinity, maxHeight: .infinity).background(AppBackdrop()).foregroundStyle(.white)
    }
}

struct SummaryView: View {
    @ObservedObject var session: LessonSession
    @Environment(AppModel.self) private var model
    @StateObject private var pop = Local(false)

    private func tile(_ text: String, _ icon: String, _ color: Color) -> some View {
        Label(text, systemImage: icon).font(.subheadline.weight(.heavy)).foregroundStyle(color)
            .padding(.horizontal, 12).padding(.vertical, 9)
            .background(color.opacity(0.16), in: Capsule())
            .overlay(Capsule().stroke(color.opacity(0.35), lineWidth: 1))
            .fixedSize()
    }
    var body: some View {
        let s = model.curriculum.subject(of: session.node.id)
        let tint = s?.colors ?? CourseTintKey.defaultValue
        let perfect = session.correctCount == session.questions.count
        HStack(spacing: 28) {
            // a trophy medallion in the course colours
            ZStack {
                Circle().fill(LinearGradient(colors: tint, startPoint: .topLeading, endPoint: .bottomTrailing)).frame(width: 150, height: 150)
                    .shadow(color: tint[1].opacity(0.6), radius: 24)
                Circle().stroke(.white.opacity(0.5), lineWidth: 4).frame(width: 128, height: 128)
                Image(systemName: perfect ? "trophy.fill" : "flag.checkered").font(.system(size: 60, weight: .black)).foregroundStyle(.white)
            }
            .scaleEffect(pop.value ? 1 : 0.4).opacity(pop.value ? 1 : 0)
            .animation(.spring(response: 0.5, dampingFraction: 0.55), value: pop.value)
            VStack(alignment: .leading, spacing: 14) {
                Text(perfect ? "Perfect lesson!" : "Lesson complete!").titleFont(32).accessibilityIdentifier("summary.title")
                Text(session.node.title).font(.headline).foregroundStyle(Theme.dim)
                HStack(spacing: 10) {
                    tile("\(session.correctCount) of \(session.questions.count) right", "checkmark.seal.fill", Theme.good)
                    if let r = session.reward { tile("+\(r.xp) XP", "bolt.fill", Theme.accent) }
                    if session.reward?.streakExtended == true { tile("\(model.streak)-day streak", "flame.fill", .orange) }
                }
                if session.reward?.goalReached == true { DailyGoalBadge(goal: model.engine.dailyGoal(model.progress), freezeEarned: session.reward?.freezeEarned == true) }
                // the Challenge edition has no tracks to spend a ticket on
                if session.earnedTicket && !model.isPlayground {
                    Button { model.path = [.garage] } label: {
                        Label("+1 race ticket: pick any track", systemImage: "ticket.fill").font(.headline.weight(.heavy))
                            .foregroundStyle(.black).padding(.horizontal, 14).padding(.vertical, 9)
                            .background(LinearGradient(colors: [Color(hex: "#ffd84d"), Color(hex: "#ff9f1a")], startPoint: .leading, endPoint: .trailing), in: Capsule())
                    }
                    .buttonStyle(PressableStyle()).accessibilityIdentifier("summary.ticket")
                }
                if session.reward?.masteryUp == true, let c = model.curriculum.concept(session.lesson.concept) {
                    Label("\(c.name): level \(model.progress.concepts[c.id]?.mastery ?? 1)", systemImage: "star.fill").foregroundStyle(Theme.good).font(.headline)
                }
                BigButton(title: "Continue", systemImage: "map.fill", id: "summary.continue") { model.popToPath() }
            }
            .frame(maxWidth: 480)
        }
        .padding(30).frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AppBackdrop(subjectID: s?.id)).foregroundStyle(.white)
        .overlay { Confetti() }
        .onAppear { pop.value = true }
    }
}

/// Shakes side to side once each time `times` goes up (a wrong answer).
struct Shake: GeometryEffect {
    var times: CGFloat
    var animatableData: CGFloat { get { times } set { times = newValue } }
    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(CGAffineTransform(translationX: 8 * sin(times * .pi * 4), y: 0))
    }
}

/// Your guess before the drive next to what the car measured, with up to three stars.
struct PredictionResult: View {
    let check: (guess: Double, measured: Double, unit: String, stars: Int)
    @StateObject private var shown = Local(false)

    var body: some View {
        let c = check
        HStack(spacing: 16) {
            column("Your guess", c.guess, Theme.accent)
            Image(systemName: "arrow.right").font(.title3.weight(.black)).foregroundStyle(Theme.dim)
            column("Measured", c.measured, Theme.sky)
            Spacer(minLength: 8)
            VStack(spacing: 4) {
                HStack(spacing: 4) {
                    ForEach(0..<3, id: \.self) { k in
                        Image(systemName: k < c.stars ? "star.fill" : "star").font(.title2.weight(.bold))
                            .foregroundStyle(k < c.stars ? Theme.accent : Theme.dim)
                            .scaleEffect(shown.value ? 1 : 0.2)
                            .animation(.spring(response: 0.4, dampingFraction: 0.5).delay(0.15 * Double(k)), value: shown.value)
                    }
                }
                Text(verdict).font(.caption.weight(.heavy)).foregroundStyle(c.stars == 3 ? Theme.accent : .white.opacity(0.85))
            }
        }
        .padding(16)
        .background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.accent.opacity(c.stars == 3 ? 0.7 : 0.2), lineWidth: 1.5))
        .onAppear { shown.value = true; if c.stars == 3 { Feedback.play(.correct) } }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("You guessed \(Expr.format(c.guess)) \(c.unit). Measured \(Expr.format(c.measured)) \(c.unit). \(c.stars) of 3 stars. \(verdict)")
        .accessibilityIdentifier("results.prediction")
    }

    private var verdict: String {
        switch check.stars {
        case 3: return "Spot on: bonus XP!"
        case 2: return "Very close!"
        case 1: return "Not bad!"
        default: return "Surprise! Now you know."
        }
    }

    private func column(_ title: String, _ v: Double, _ color: Color) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title.uppercased()).font(.caption2.weight(.black)).tracking(1.2).foregroundStyle(Theme.dim)
            Text("\(Expr.format((v * 100).rounded() / 100)) \(check.unit)").font(.system(.title2, design: .rounded).weight(.heavy)).foregroundStyle(color)
                .monospacedDigit()
        }
    }
}
