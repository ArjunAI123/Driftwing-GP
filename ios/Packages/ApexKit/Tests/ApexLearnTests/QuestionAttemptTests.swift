import Foundation
import Testing
@testable import ApexLearn

@Suite("Check questions: three tries, hints, and new versions")
struct QuestionAttemptTests {
    func question(_ id: String) -> Curriculum.Question {
        curriculum.lessons.flatMap { $0.lesson!.check }.first { $0.id == id }!
    }

    @Test("the expression engine: arithmetic, powers, functions, comparisons and number formatting")
    func expressions() {
        #expect(Expr.eval("2 + 3 * 4", [:]) == 14)
        #expect(Expr.eval("v^2/(2*b)", ["v": 30, "b": 12]) == 37.5)
        #expect(Expr.eval("sqrt(16) + min(3, 5) + round(2.5)", [:]) == 10)
        #expect(Expr.eval("a*x+b <= 15", ["a": 2, "x": 7, "b": 1]) == 1)
        #expect(Expr.eval("-2 * 3", [:]) == -6)
        #expect(Expr.eval("1 +", [:]) == nil)
        #expect(Expr.eval("unknown + 1", [:]) == nil)
        #expect(Expr.format(1700) == "1,700")
        #expect(Expr.format(400000) == "400,000")
        #expect(Expr.format(16.2) == "16.2")
        #expect(Expr.format(-5) == "−5")
        #expect(Expr.format(54.00000000001) == "54")
        #expect(Expr.fill("{a} × {b} = {a*b}", ["a": 25, "b": 4]) == "25 × 4 = 100")
    }

    @Test("wrong twice gives hints, a third miss shows the solution, and you can't move on")
    func threeTries() {
        var a = QuestionAttempt(question: question("w1-speed-1"), fallbackHint: nil)
        #expect(a.submit(number: 50) == .tryAgain)
        #expect(a.phase == .tryAgain(hint: "speed = distance ÷ time", triesLeft: 2))
        #expect(a.submit(number: 60) == .tryAgain)
        #expect(a.triesLeft == 1)
        #expect(a.submit(number: 70) == .failed)
        guard case .failed(let solution) = a.phase else { Issue.record("should have failed"); return }
        #expect(solution.contains("speed = distance ÷ time") && solution.contains("1,700 ÷ 20 = 85"))
        #expect(!a.canAnswer && !a.isSolved)
        // the same question, new numbers, three fresh tries
        a.nextVersion()
        #expect(a.round == 1 && a.tries == 0 && a.phase == .answering)
        #expect(a.question.id == "w1-speed-1~1")
        #expect(a.question.prompt != question("w1-speed-1").prompt)
        #expect(a.submit(number: a.question.value!) == .correct)
        #expect(a.isSolved && !a.solvedFirstVersion, "a later version doesn't count towards the score")
    }

    @Test("right on the second or third try counts, and shows the explanation")
    func laterTries() {
        var a = QuestionAttempt(question: question("w1-speed-2"), fallbackHint: nil)
        #expect(a.submit(choice: 0) == .tryAgain)
        #expect(a.wrongChoices == [0])
        #expect(a.submit(choice: 2) == .correct)
        #expect(a.phase == .solved(explanation: question("w1-speed-2").explain))
        #expect(a.solvedFirstVersion)
        #expect(a.submit(choice: 1) == .correct, "no more tries once solved")
    }

    @Test("\"Try a new one\" really changes the numbers from one version to the next")
    func versionsChange() {
        var repeats = 0, total = 0
        for q in curriculum.lessons.flatMap({ $0.lesson!.check }) where q.retries?.first?.vars != nil {
            for round in 1...6 {
                total += 1
                if q.variant(round: round, seed: 7).prompt == q.variant(round: round + 1, seed: 7).prompt { repeats += 1 }
            }
        }
        #expect(Double(repeats) / Double(total) < 0.1, "\(repeats) of \(total) consecutive versions repeated")
    }

    @Test("a question with no hint of its own uses the lesson's formula")
    func fallbackHint() {
        var q = question("w1-speed-1"); q.hint = nil
        var a = QuestionAttempt(question: q, fallbackHint: "speed = distance ÷ time")
        a.submit(number: 1)
        #expect(a.hint == "speed = distance ÷ time")
    }

    @Test("every question has a hint and makes clean new versions with the right answer key")
    func everyQuestionHasVersions() {
        for n in curriculum.lessons {
            for q in n.lesson!.check {
                #expect(!(q.hint ?? "").isEmpty, "\(q.id) has no hint")
                #expect(!(q.retries ?? []).isEmpty, "\(q.id) has no retry template")
                var prompts = Set<String>()
                for round in 1...8 {
                    let v = q.variant(round: round, seed: 42)
                    prompts.insert(v.prompt + (v.choices ?? []).joined())
                    #expect(v.type == q.type)
                    #expect(v.id == "\(q.id)~\(round)")
                    for text in [v.prompt, v.explain, v.hint ?? ""] + (v.choices ?? []) {
                        #expect(!text.contains("{") && !text.contains("}"), "\(v.id): unfilled template in \(text)")
                    }
                    switch v.type {
                    case .numeric:
                        let value = v.value!
                        #expect(Expr.isClean(value) && v.isCorrect(number: value), "\(v.id): \(value)")
                    case .choice:
                        let cs = v.choices!
                        #expect(cs.count == 4 && Set(cs).count == 4, "\(v.id): choices \(cs)")
                        #expect(v.isCorrect(choice: v.correct!), "\(v.id)")
                    case .trueFalse:
                        #expect(v.truth != nil && v.isCorrect(bool: v.truth!), "\(v.id)")
                    }
                }
                // templates with numbers really do change them
                if q.retries?.contains(where: { $0.vars != nil }) == true { #expect(prompts.count > 1, "\(q.id): versions are all the same") }
            }
        }
    }
}

@Suite("Show your working: likely slips")
struct SlipTests {
    func q(_ v: Double, tol: Double? = nil) -> Curriculum.Question {
        Curriculum.Question(id: "t", type: .numeric, prompt: "?", choices: nil, correct: nil, value: v, tolerance: tol,
                            unit: nil, truth: nil, explain: "", hint: nil, retries: nil, measure: nil)
    }

    @Test("names the usual slips behind a wrong number")
    func slips() {
        func says(_ v: Double, _ n: Double, _ word: String) -> Bool { q(v).slip(for: n)?.contains(word) == true }
        #expect(says(25, -25, "sign"))
        #expect(says(37.5, 38, "rounding"))
        #expect(says(30, 60, "2 times"))
        #expect(says(20, 72, "km/h"))          // 20 m/s typed as 72 (km/h)
        #expect(says(5, 300, "minutes"))
        #expect(says(7, 7000, "kilometres"))
        #expect(says(4.5, 45, "decimal point"))
        #expect(says(0.25, 4, "flipped"))
        #expect(says(9, 81, "square"))
        #expect(q(30).slip(for: 30) == nil)    // right answers have no slip
        #expect(q(30).slip(for: 11) == nil)    // nothing fits: no guess
    }

    @Test("a wrong typed number puts the slip on the attempt; a new version clears it")
    func onAttempt() {
        var a = QuestionAttempt(question: q(12), fallbackHint: "d = s × t")
        a.submit(number: 120)
        #expect(a.slip?.contains("decimal point") == true)
        a.submit(number: 5)
        #expect(a.slip == nil)
        a.submit(number: 5)
        a.nextVersion()
        #expect(a.slip == nil)
    }
}
