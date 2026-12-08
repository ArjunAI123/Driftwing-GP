import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// A short run of questions outside a lesson (spaced review, the daily warm-up): the same three
/// tries, hints and new versions as lessons, but mistakes never cost hearts.
struct PracticeView: View {
    @Environment(AppModel.self) private var model
    let title: String
    let icon: String
    /// A "Fix your mistakes" round: solving a question without needing a new version fixes it.
    var fixingMistakes = false
    let load: () -> [Curriculum.Question]
    let hint: (Curriculum.Question) -> String?
    let onFinish: (_ correct: Int, _ total: Int) -> (message: String, reward: ProgressEngine.Reward?)
    @StateObject private var state = Local(PracticeState())

    struct PracticeState { var questions: [Curriculum.Question] = []; var index = 0; var correct = 0; var attempt: QuestionAttempt?; var done: String?; var goalReached = false; var freezeEarned = false }

    private func start(_ i: Int) {
        let qs = state.value.questions
        state.value.attempt = i < qs.count ? QuestionAttempt(question: qs[i], fallbackHint: hint(qs[i]), seed: UInt64(abs(qs[i].id.hashValue)) &+ UInt64(Date().timeIntervalSince1970)) : nil
    }

    var body: some View {
        VStack(spacing: 16) {
            HStack(spacing: 14) {
                Button { Narrator.shared.stop(); model.path.removeLast() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Close").accessibilityIdentifier("practice.close")
                ProgressBar(value: state.value.questions.isEmpty ? 0 : Double(state.value.index) / Double(state.value.questions.count))
                Label(title, systemImage: icon).font(.headline.weight(.heavy)).foregroundStyle(Theme.good).lineLimit(1).fixedSize()
            }
            ScrollView {
                VStack(spacing: 18) {
                    if let message = state.value.done {
                        VStack(spacing: 14) {
                            Image(systemName: "checkmark.seal.fill").font(.system(size: 64)).foregroundStyle(Theme.good)
                            Text("\(title) done!").titleFont().accessibilityIdentifier("practice.title")
                            Text(message).font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                            if state.value.goalReached { DailyGoalBadge(goal: model.engine.dailyGoal(model.progress), freezeEarned: state.value.freezeEarned) }
                            BigButton(title: "Continue", systemImage: "map.fill", id: "review.done") { model.path.removeLast() }
                        }
                        .padding(.top, 20)
                    } else if let a = state.value.attempt {
                        QuestionView(attempt: a) { c, n, b in answer(c, n, b) }
                            .id(a.question.id)
                        AttemptFooter(attempt: a, onContinue: next, onNewVersion: {
                            guard var at = state.value.attempt else { return }
                            at.nextVersion(); state.value.attempt = at; Feedback.play(.newVersion)
                        })
                    }
                }
                .frame(maxWidth: 640).frame(maxWidth: .infinity)
            }
        }
        .padding(20).background(AppBackdrop()).foregroundStyle(.white)
        .onAppear { if state.value.questions.isEmpty { state.value.questions = load(); start(0) } }
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    private func answer(_ c: Int?, _ n: Double?, _ b: Bool?) {
        guard var at = state.value.attempt else { return }
        let r = at.submit(choice: c, number: n, bool: b)
        state.value.attempt = at
        if r == .correct && at.round == 0 { state.value.correct += 1 }
        if fixingMistakes {
            if r == .correct && at.round == 0 { model.update { model.engine.clearMistake(&$0, questionID: at.original.id) } }
        } else if r != .correct && at.round == 0 && at.tries == 1 {
            model.update { model.engine.noteMistake(&$0, questionID: at.original.id) }
        }
        Feedback.play(r == .correct ? .correct : .wrong)
        if r != .tryAgain, let concept = model.engine.concept(ofQuestion: at.original.id) {
            model.update { model.engine.recordAnswer(&$0, concept: concept, correct: r == .correct, review: true, now: model.now) }
        }
    }

    private func next() {
        state.value.index += 1
        if state.value.index >= state.value.questions.count {
            Feedback.play(.complete)
            let f = onFinish(state.value.correct, state.value.questions.count)
            state.value.goalReached = f.reward?.goalReached == true
            state.value.freezeEarned = f.reward?.freezeEarned == true
            state.value.done = f.message
            state.value.attempt = nil
        } else { start(state.value.index) }
    }
}

/// Spaced review: five questions on one concept. Finishing refills hearts.
public struct ReviewView: View {
    @Environment(AppModel.self) private var model
    let concept: String
    public init(concept: String) { self.concept = concept }

    public var body: some View {
        PracticeView(title: "Practice: \(model.curriculum.concept(concept)?.name ?? "")", icon: "arrow.triangle.2.circlepath") {
            let seed = model.engine.dayKey(model.now).utf8.reduce(UInt64(0xcbf2_9ce4_8422_2325)) { ($0 ^ UInt64($1)) &* 0x100_0000_01b3 }
            return model.engine.reviewQuestions(concept: concept, count: 5, seed: seed)
        } hint: { _ in
            formulas(model.curriculum.lessons(for: concept))
        } onFinish: { correct, total in
            var r: ProgressEngine.Reward?
            model.update { r = model.engine.completeReview(&$0, concept: concept, score: Double(correct) / Double(max(1, total)), now: model.now) }
            return ("\(correct) of \(total) right: +\(r?.xp ?? 0) XP. Your hearts are full again.", r)
        }
    }
}

/// The daily warm-up: five quick questions with fresh numbers from the topics you find hardest.
public struct WarmUpView: View {
    @Environment(AppModel.self) private var model
    public init() {}

    public var body: some View {
        PracticeView(title: "Daily warm-up", icon: "sun.max.fill") {
            model.engine.warmUpQuestions(model.progress, subject: model.subjectID, now: model.now)
        } hint: { q in
            model.engine.concept(ofQuestion: q.id).map { formulas(model.curriculum.lessons(for: $0)) } ?? nil
        } onFinish: { correct, total in
            var r: ProgressEngine.Reward?
            model.update { r = model.engine.completeWarmUp(&$0, correct: correct, now: model.now) }
            return ("\(correct) of \(total) right first time: +\(r?.xp ?? 0) XP. See you tomorrow for a new set!", r)
        }
    }
}

/// Puzzle of the day: one multi-step problem. Solving it without needing new numbers counts as solved.
public struct PuzzleView: View {
    @Environment(AppModel.self) private var model
    public init() {}

    public var body: some View {
        PracticeView(title: "Puzzle of the day", icon: "puzzlepiece.fill") {
            model.engine.todaysPuzzle(model.progress, subject: model.subjectID, now: model.now).map { [model.engine.puzzleQuestion($0, now: model.now, progress: model.progress)] } ?? []
        } hint: { q in q.hint } onFinish: { correct, _ in
            var r: ProgressEngine.Reward?
            model.update { r = model.engine.completePuzzle(&$0, solved: correct > 0, now: model.now) }
            let n = model.progress.puzzlesSolved ?? 0
            let head = correct > 0 ? "Solved! +\(r?.xp ?? 0) XP. That's \(n == 1 ? "your first puzzle" : "\(n) puzzles solved")." : "Finished: +\(r?.xp ?? 0) XP for sticking with it."
            return (head + " A new puzzle tomorrow.", r)
        }
    }
}

/// Fix your mistakes: up to five questions the player got wrong on the first try, with new numbers.
public struct MistakesView: View {
    @Environment(AppModel.self) private var model
    public init() {}

    public var body: some View {
        PracticeView(title: "Fix your mistakes", icon: "wrench.and.screwdriver.fill", fixingMistakes: true) {
            model.engine.mistakeQuestions(model.progress, subject: model.subjectID, now: model.now)
        } hint: { q in
            model.engine.concept(ofQuestion: q.id).map { formulas(model.curriculum.lessons(for: $0)) } ?? nil
        } onFinish: { correct, total in
            var r: ProgressEngine.Reward?
            model.update { r = model.engine.completeMistakes(&$0, fixed: correct, now: model.now) }
            let left = model.engine.mistakes(model.progress, subject: model.subjectID).count
            let tail = left == 0 ? "No mistakes left to fix. Nice work!" : "\(left) still to fix: they'll come back with new numbers."
            return ("You fixed \(correct) of \(total): +\(r?.xp ?? 0) XP. \(tail)", r)
        }
    }
}

/// The lessons' formulas, as a fallback hint.
func formulas(_ lessons: [Curriculum.Node]) -> String? {
    let f = Array(Set(lessons.flatMap { $0.lesson!.cards.compactMap(\.formula) })).sorted()
    return f.isEmpty ? nil : f.joined(separator: "   ")
}
