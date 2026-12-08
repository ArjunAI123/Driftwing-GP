import Foundation
import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// One pass through a lesson: cards → (prediction) → (choice) → activity → results → check → reward.
@MainActor
final class LessonSession: ObservableObject {
    enum Step: Hashable { case card(Int), predict, choose, race, results, question(Int), outOfHearts, summary }

    let node: Curriculum.Node
    let lesson: Curriculum.Lesson
    let model: AppModel
    @Published var step: Step = .card(0)
    @Published var choice: Double
    @Published var controller: RaceController?
    @Published var feedback: (correct: Bool, text: String)?
    /// The player's guess before the drive, compared with what the run measured afterwards.
    @Published var predictionGuess: Double?
    /// This finish was the lesson's first, so it earned a race ticket.
    @Published var earnedTicket = false
    /// The check question on screen: its tries, hint and new-number versions.
    @Published var attempt: QuestionAttempt?
    @Published var reward: ProgressEngine.Reward?
    @Published var paused = false
    private(set) var correctCount = 0
    private(set) var answered = 0
    private var activity: ActivityRun?

    init(node: Curriculum.Node, model: AppModel) {
        self.node = node; self.lesson = node.lesson!; self.model = model
        let r = node.lesson!.activity.choiceRange ?? [0, 100]
        // a sensible starting value for the player's number: the middle of the range, rounded
        choice = ((r[0] + r[1]) / 2).rounded()
    }

    var spec: ActivitySpec { lesson.activity }
    var questions: [Curriculum.Question] { lesson.check }
    var status: ActivityRun.Status? { activity?.status }
    var outcome: ActivityRun.Outcome? { activity?.outcome }
    var telemetry: Telemetry? { activity?.run.telemetry }
    var flights: [Flight] { activity?.run.flights.flights ?? [] }

    /// Advances past the concept cards and any pre-race steps.
    func next() {
        switch step {
        case .card(let i):
            if i + 1 < lesson.cards.count { step = .card(i + 1) }
            else if spec.predict != nil { step = .predict }
            else if spec.needsChoice { step = .choose }
            else { startRace() }
        case .predict: spec.needsChoice ? (step = .choose) : startRace()
        case .choose: startRace()
        case .results:
            if activity?.status == .passed {
                if model.engine.canPlayLesson(model.progress, now: model.now) { step = .question(0); startAttempt(0) } else { step = .outOfHearts }
            }
            else { startRace() }
        default: break
        }
    }

    func startRace() {
        let a = ActivityRun(spec: spec, car: model.car, choice: spec.needsChoice ? choice : nil)
        activity = a
        controller = RaceController(mode: .activity(a), settings: model.progress.controls, ghost: nil, units: spec.kind == .cruiseConvert ? .kmh : .ms)
        paused = false
        step = .race
    }

    /// Called by the race screen when the activity has ended.
    func raceEnded() { if step == .race { step = .results; model.notePlayTime() } }

    func retry() { startRace() }

    // MARK: questions

    /// The lesson's formulas: the hint for any question without its own.
    var formulaHint: String? {
        let f = lesson.cards.compactMap(\.formula)
        return f.isEmpty ? nil : f.joined(separator: "   ")
    }

    func startAttempt(_ i: Int) {
        guard i < questions.count else { return }
        attempt = QuestionAttempt(question: questions[i], fallbackHint: formulaHint, seed: UInt64(abs(questions[i].id.hashValue)) &+ UInt64(Date().timeIntervalSince1970))
    }

    /// One try at the question on screen. Three misses cost a heart and show the solution; the
    /// player then tries a new version until they get one right.
    func answer(choice: Int? = nil, number: Double? = nil, bool: Bool? = nil) {
        guard var a = attempt, a.canAnswer else { return }
        let result = a.submit(choice: choice, number: number, bool: bool)
        attempt = a
        // wrong on the first try: it comes back later in "Fix your mistakes"
        if result != .correct && a.round == 0 && a.tries == 1 {
            model.update { model.engine.noteMistake(&$0, questionID: a.original.id) }
        }
        switch result {
        case .correct:
            Feedback.play(a.round == 0 && a.tries == 1 ? .correct : .solved)
            if a.round == 0 { correctCount += 1 }
            answered += 1
            model.update { model.engine.recordAnswer(&$0, concept: lesson.concept, correct: true, review: false, now: model.now) }
        case .failed:
            Feedback.play(.wrong)
            model.update { model.engine.recordAnswer(&$0, concept: lesson.concept, correct: false, review: false, now: model.now) }
        case .tryAgain:
            Feedback.play(.wrong)
        }
    }

    /// After three misses: the same question with new numbers (or a heart refill first).
    func tryNewVersion() {
        guard var a = attempt else { return }
        if model.hearts == 0 { step = .outOfHearts; return }
        a.nextVersion()
        attempt = a
        Feedback.play(.newVersion)
    }

    /// The prediction question isn't graded with hearts: it's a guess before the experiment.
    /// Without an exact answer (`value`), it's just locked in: the drive will show how close it was.
    func answerPrediction(_ q: Curriculum.Question, number: Double) -> Bool {
        predictionGuess = number
        Feedback.play(.unlock)
        guard q.value != nil else {
            feedback = (true, "Locked in: \(Expr.format(number)) \(q.unit ?? ""). \(q.explain)")
            return true
        }
        let ok = q.isCorrect(number: number)
        feedback = (ok, (ok ? "Spot on! " : "Good guess, but ") + q.explain)
        return ok
    }

    /// Guess and measurement for the results screen, and 0–3 stars for how close the guess was
    /// (within 5%, 15% or 30%).
    var predictionCheck: (guess: Double, measured: Double, unit: String, stars: Int)? {
        guard let q = spec.predict, let m = q.measure, let g = predictionGuess, let v = activity?.measured[m] else { return nil }
        let err = abs(g - v) / max(abs(v), 0.001)
        let stars = err <= 0.05 ? 3 : err <= 0.15 ? 2 : err <= 0.3 ? 1 : 0
        return (g, v, q.unit ?? "", stars)
    }

    func continueAfterFeedback() {
        feedback = nil
        switch step {
        case .predict: next()
        case .question(let i):
            guard attempt?.isSolved == true else { return }   // no moving on until it's right
            if model.hearts == 0 && i + 1 < questions.count { step = .outOfHearts; return }
            if i + 1 < questions.count { step = .question(i + 1); startAttempt(i + 1) } else { finish() }
        default: break
        }
    }

    private func finish() {
        let score = questions.isEmpty ? 1 : Double(correctCount) / Double(questions.count)
        var r: ProgressEngine.Reward?
        // bonus XP for a clever experiment or a spot-on prediction
        let bonus = (activity?.outcome.bonus ?? false) || predictionCheck?.stars == 3
        earnedTicket = model.progress.nodes[node.id]?.completed != true
        let before = model.progress
        model.update { r = model.engine.completeLesson(&$0, nodeID: node.id, score: score, bonus: bonus, now: model.now) }
        model.checkMilestone(nodeID: node.id, before: before)
        reward = r
        Feedback.play(.complete)
        model.notePlayTime()
        step = .summary
    }

    /// After a refill review, pick up the check where it stopped.
    func resumeQuestions() {
        guard case .outOfHearts = step else { return }
        let i = min(answered, questions.count - 1)
        step = .question(i)
        // pick up a failed question with a new version; otherwise start the slot fresh
        if var a = attempt, a.original.id == questions[i].id { a.nextVersion(); attempt = a } else { startAttempt(i) }
    }

    var score: Double { questions.isEmpty ? 1 : Double(correctCount) / Double(questions.count) }
}
