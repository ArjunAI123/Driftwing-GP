import Foundation

// MARK: retry templates

extension Curriculum {
    /// How to build "the same question with different numbers" after a player misses one three
    /// times. Text in `{…}` is an expression over the variables (`{d*t}`, `{v^2/(2*b)}`), filled in
    /// with fresh numbers each time. A template with no `vars` is a fixed alternate question.
    public struct Retry: Codable, Sendable, Hashable {
        /// Variable → [lowest, highest, step].
        public var vars: [String: [Double]]?
        /// Must be true (non-zero) for a set of numbers to be used, e.g. "a*x-b > 0".
        public var `where`: String?
        public var prompt: String
        /// Numeric questions: the answer expression.
        public var answer: String?
        /// Choice questions: choice templates and which one is right (they're shuffled after).
        public var choices: [String]?
        public var correct: Int?
        /// True/false questions: an expression that is non-zero when the statement is true.
        public var truth: String?
        public var explain: String
        public var hint: String?
        public var unit: String?
    }
}

/// How friendly a question's new numbers are, matched to how the player is doing on the topic:
/// smaller, rounder numbers while they're struggling (and always after three misses), the full
/// range with less tidy numbers once they're strong.
public enum NumberLevel: String, Sendable, Codable, CaseIterable {
    case easier, standard, harder
}

extension Curriculum.Question {
    /// The question asked on round `round` (0 = this one). Later rounds come from `retries` in turn,
    /// with new numbers each time; without templates the same question comes back with its choices
    /// shuffled. `level` steers which numbers are drawn; when no friendly set works for a template,
    /// it falls back to the template's whole range.
    public func variant(round: Int, seed: UInt64, level: NumberLevel = .standard) -> Curriculum.Question {
        guard round > 0 else { return self }
        // seed each round independently: offsetting by SplitMix's own step would just shift one
        // sequence, so neighbouring rounds landed on the same numbers
        var rng = SplitMix64(seed: (seed ^ 0x5DEE_CE66_D1B5_4A32) &* 0xA24B_AED4_963E_E407 &+ UInt64(round) &* 0xD1B5_4A32_D192_ED03)
        _ = rng.next()
        if let rs = retries, !rs.isEmpty {
            let r = rs[(round - 1) % rs.count]
            for lv in level == .standard ? [NumberLevel.standard] : [level, .standard] {
                for _ in 0..<400 {
                    if let q = r.make(from: self, round: round, rng: &rng, level: lv), q.prompt != prompt || q.choices != choices { return q }
                }
            }
        }
        var q = self
        q.id = "\(id)~\(round)"
        q.shuffleChoices(&rng)
        return q
    }

    mutating func shuffleChoices(_ rng: inout SplitMix64) {
        guard let c = choices, let k = correct else { return }
        var order = Array(c.indices)
        for i in stride(from: order.count - 1, to: 0, by: -1) { order.swapAt(i, Int(rng.next() % UInt64(i + 1))) }
        choices = order.map { c[$0] }
        correct = order.firstIndex(of: k)
    }
}

extension Curriculum.Retry {
    /// One question from this template, or nil when the drawn numbers don't make a clean one.
    func make(from q: Curriculum.Question, round: Int, rng: inout SplitMix64, level: NumberLevel = .standard) -> Curriculum.Question? {
        var env: [String: Double] = [:]
        for (name, spec) in (vars ?? [:]).sorted(by: { $0.key < $1.key }) where spec.count == 3 && spec[2] > 0 {
            let options = Self.options(spec, level: level)
            env[name] = options[Int(rng.next() % UInt64(options.count))]
        }
        if let w = `where` { guard let v = Expr.eval(w, env), v != 0 else { return nil } }
        guard let promptText = Expr.fill(prompt, env), let explainText = Expr.fill(explain, env) else { return nil }
        var out = q
        out.id = "\(q.id)~\(round)"
        out.prompt = promptText
        out.explain = explainText
        out.hint = hint.flatMap { Expr.fill($0, env) } ?? q.hint
        out.unit = unit ?? q.unit
        out.retries = nil
        switch q.type {
        case .numeric:
            guard let a = answer.flatMap({ Expr.eval($0, env) }), a.isFinite, Expr.isClean(a) else { return nil }
            out.value = (a * 1_000_000).rounded() / 1_000_000
        case .choice:
            guard let cs = choices, let k = correct, k < cs.count else { return nil }
            let filled = cs.compactMap { Expr.fill($0, env) }
            guard filled.count == cs.count, Set(filled).count == filled.count else { return nil }
            out.choices = filled; out.correct = k
            out.shuffleChoices(&rng)
        case .trueFalse:
            guard let t = truth.flatMap({ Expr.eval($0, env) }) else { return nil }
            out.truth = t != 0
        }
        return out
    }
}

extension Curriculum.Retry {
    /// The values a template variable can take at a level. Easier: the lower 60% of the range,
    /// keeping round numbers (multiples of 5 or 10, or whole numbers for decimal steps) when there
    /// are any. Harder: the upper half, keeping the less tidy ones when there are any.
    static func options(_ spec: [Double], level: NumberLevel) -> [Double] {
        let n = max(0, Int(((spec[1] - spec[0]) / spec[2]).rounded()))
        let all = (0...n).map { ((spec[0] + spec[2] * Double($0)) * 1_000_000).rounded() / 1_000_000 }
        guard all.count > 2 else { return all }
        func isRound(_ v: Double) -> Bool {
            let whole = abs(v - v.rounded()) < 1e-9
            if spec[2] < 1 { return whole }
            return whole && (abs(v) <= 10 || Int(v.rounded()) % 5 == 0)
        }
        switch level {
        case .standard: return all
        case .easier:
            let low = Array(all.prefix(max(2, Int((Double(all.count) * 0.6).rounded()))))
            let round = low.filter(isRound)
            return round.count >= 2 ? round : low
        case .harder:
            let high = Array(all.suffix(max(2, all.count / 2)))
            let untidy = high.filter { !isRound($0) }
            return untidy.count >= 2 ? untidy : high
        }
    }
}

/// A small, seedable random generator, so a given round always gives the same numbers.
public struct SplitMix64: Sendable {
    private var state: UInt64
    public init(seed: UInt64) { state = seed }
    public mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }
}

// MARK: expressions

/// Arithmetic for the templates: numbers, variables, + − × ÷ ^, brackets, comparisons
/// (< <= > >= == !=, giving 1 or 0) and sqrt, round, min, max, abs.
public enum Expr {
    public static func eval(_ s: String, _ env: [String: Double]) -> Double? {
        var p = Parser(tokens: tokenize(s), env: env)
        guard let v = p.comparison(), p.i == p.tokens.count else { return nil }
        return v
    }

    /// Replaces every `{expression}` in the text with its formatted value.
    public static func fill(_ text: String, _ env: [String: Double]) -> String? {
        var out = "", rest = Substring(text)
        while let open = rest.firstIndex(of: "{") {
            out += rest[..<open]
            guard let close = rest[open...].firstIndex(of: "}") else { return nil }
            guard let v = eval(String(rest[rest.index(after: open)..<close]), env), v.isFinite else { return nil }
            out += format(v)
            rest = rest[rest.index(after: close)...]
        }
        return out + rest
    }

    /// Up to two decimals, no trailing zeros, thousands separators, and a real minus sign.
    public static func format(_ v: Double) -> String {
        let r = (v * 100).rounded() / 100
        let f = NumberFormatter()
        f.locale = Locale(identifier: "en_GB")
        f.numberStyle = .decimal
        f.maximumFractionDigits = 2
        f.usesGroupingSeparator = abs(r) >= 1000
        let s = f.string(from: NSNumber(value: abs(r))) ?? String(abs(r))
        return r < 0 ? "−" + s : s
    }

    /// At most two decimal places: answers a child can type.
    public static func isClean(_ v: Double) -> Bool { abs(v * 100 - (v * 100).rounded()) < 1e-6 }

    enum Token: Equatable { case num(Double), id(String), op(String) }

    static func tokenize(_ s: String) -> [Token] {
        var out: [Token] = [], chars = Array(s), i = 0
        while i < chars.count {
            let c = chars[i]
            if c.isWhitespace { i += 1; continue }
            if c.isNumber || c == "." {
                var j = i; while j < chars.count, chars[j].isNumber || chars[j] == "." { j += 1 }
                out.append(.num(Double(String(chars[i..<j])) ?? .nan)); i = j
            } else if c.isLetter || c == "_" {
                var j = i; while j < chars.count, chars[j].isLetter || chars[j].isNumber || chars[j] == "_" { j += 1 }
                out.append(.id(String(chars[i..<j]))); i = j
            } else if i + 1 < chars.count, ["<=", ">=", "==", "!="].contains(String(chars[i...i + 1])) {
                out.append(.op(String(chars[i...i + 1]))); i += 2
            } else {
                out.append(.op(c == "−" ? "-" : c == "×" ? "*" : c == "÷" ? "/" : String(c))); i += 1
            }
        }
        return out
    }

    struct Parser {
        let tokens: [Token]
        let env: [String: Double]
        var i = 0

        mutating func eat(_ op: String) -> Bool {
            if i < tokens.count, tokens[i] == .op(op) { i += 1; return true }
            return false
        }

        mutating func comparison() -> Double? {
            guard let a = additive() else { return nil }
            for op in ["<=", ">=", "==", "!=", "<", ">"] where eat(op) {
                guard let b = additive() else { return nil }
                let r: Bool
                switch op {
                case "<=": r = a <= b + 1e-9
                case ">=": r = a >= b - 1e-9
                case "==": r = abs(a - b) < 1e-9
                case "!=": r = abs(a - b) >= 1e-9
                case "<": r = a < b - 1e-9
                default: r = a > b + 1e-9
                }
                return r ? 1 : 0
            }
            return a
        }

        mutating func additive() -> Double? {
            guard var v = term() else { return nil }
            while true {
                if eat("+") { guard let b = term() else { return nil }; v += b }
                else if eat("-") { guard let b = term() else { return nil }; v -= b }
                else { return v }
            }
        }

        mutating func term() -> Double? {
            guard var v = unary() else { return nil }
            while true {
                if eat("*") { guard let b = unary() else { return nil }; v *= b }
                else if eat("/") { guard let b = unary(), b != 0 else { return nil }; v /= b }
                else if eat("%") { guard let b = unary(), b != 0 else { return nil }; v = v.truncatingRemainder(dividingBy: b) }
                else { return v }
            }
        }

        mutating func unary() -> Double? {
            if eat("-") { return unary().map { -$0 } }
            return power()
        }

        mutating func power() -> Double? {
            guard let base = primary() else { return nil }
            if eat("^") { guard let e = unary() else { return nil }; return pow(base, e) }
            return base
        }

        mutating func primary() -> Double? {
            guard i < tokens.count else { return nil }
            let t = tokens[i]; i += 1
            switch t {
            case .num(let v): return v.isNaN ? nil : v
            case .op("("):
                guard let v = comparison(), eat(")") else { return nil }
                return v
            case .id(let name):
                if eat("(") {
                    var args: [Double] = []
                    if !eat(")") {
                        repeat { guard let a = comparison() else { return nil }; args.append(a) } while eat(",")
                        guard eat(")") else { return nil }
                    }
                    switch (name, args.count) {
                    case ("sqrt", 1): return args[0] >= 0 ? args[0].squareRoot() : nil
                    case ("round", 1): return args[0].rounded()
                    case ("abs", 1): return abs(args[0])
                    case ("min", 2...): return args.min()
                    case ("max", 2...): return args.max()
                    default: return nil
                    }
                }
                return env[name]
            default: return nil
            }
        }
    }
}

// MARK: likely slips

extension Curriculum.Question {
    /// For a wrong typed number: the slip it most likely came from, in words for the player
    /// ("You're 3.6 times out: that's the gap between m/s and km/h"). Nil when nothing fits.
    public func slip(for n: Double) -> String? {
        guard type == .numeric, let v = value, n.isFinite, !isCorrect(number: n) else { return nil }
        let tol = max(tolerance ?? 0, abs(v) * 0.005, 1e-6)
        func near(_ x: Double) -> Bool { abs(n - x) <= max(tol, abs(x) * 0.005) }
        if v != 0 && near(-v) { return "Right size, wrong sign: check whether it should be negative or positive." }
        if v != 0 && abs(n - v) <= abs(v) * 0.05 { return "Very close! Check your rounding, or do the last step again more carefully." }
        if v != 0 && (near(v * 2) || near(v / 2)) { return "You're exactly 2 times out: check for a ½ or a 2 in the formula." }
        if v != 0 && (near(v * 3.6) || near(v / 3.6)) { return "You're 3.6 times out: that's the gap between m/s and km/h." }
        for f in [3600.0, 60.0] where v != 0 && (near(v * f) || near(v / f)) {
            return f == 60 ? "You're 60 times out: check seconds against minutes (or minutes against hours)." : "You're 3,600 times out: check seconds against hours."
        }
        for (f, words) in [(1000.0, "1,000 times out: check metres against kilometres (or grams against kilograms)"),
                           (100.0, "100 times out: check centimetres against metres, or a percentage"),
                           (10.0, "10 times out: check where the decimal point goes")] where v != 0 && (near(v * f) || near(v / f)) {
            return "Right digits, but \(words)."
        }
        if v != 0 && abs(v) != 1 && near(1 / v) { return "That's the answer flipped over: check which number you divide by which." }
        if v > 0 && v != 1 && (near(v * v) || near(v.squareRoot())) { return "Close to the square (or square root) of the answer: check for a missing or extra ² or √." }
        return nil
    }
}

// MARK: three tries

/// One question slot in a lesson check: up to three tries, a hint after each miss, the worked
/// answer after the third, then the same question with new numbers until the player gets one right.
public struct QuestionAttempt: Sendable {
    public static let maxTries = 3

    public enum Phase: Equatable, Sendable {
        /// Waiting for an answer.
        case answering
        /// Wrong, with tries left: show the hint and let them answer again.
        case tryAgain(hint: String, triesLeft: Int)
        /// Right (on any try): show the explanation; they can move on.
        case solved(explanation: String)
        /// Three misses: show how to solve it; they must try a new version before moving on.
        case failed(solution: String)
    }

    public enum Result: Equatable, Sendable { case correct, tryAgain, failed }

    public let original: Curriculum.Question
    public private(set) var question: Curriculum.Question
    public private(set) var phase: Phase = .answering
    public private(set) var tries = 0
    /// 0 = the original question; 1, 2, … = versions with new numbers.
    public private(set) var round = 0
    /// Choices already tried and wrong on this version (shown crossed out).
    public private(set) var wrongChoices: Set<Int> = []
    /// After a wrong typed number: the slip it most likely came from (see `Question.slip(for:)`).
    public private(set) var slip: String?
    private let fallbackHint: String?
    private let seed: UInt64

    public init(question: Curriculum.Question, fallbackHint: String?, seed: UInt64 = 1) {
        original = question; self.question = question; self.fallbackHint = fallbackHint; self.seed = seed
    }

    /// The hint for the question on screen: its own, else the lesson's formula.
    public var hint: String { question.hint ?? fallbackHint ?? "Read the question again slowly and pick out the numbers you need." }
    public var triesLeft: Int { Self.maxTries - tries }
    /// Right within three tries on the original question: what counts towards the lesson score.
    public var solvedFirstVersion: Bool { round == 0 && isSolved }
    public var isSolved: Bool { if case .solved = phase { return true }; return false }
    public var canAnswer: Bool {
        switch phase { case .answering, .tryAgain: return true; default: return false }
    }

    @discardableResult
    public mutating func submit(choice: Int? = nil, number: Double? = nil, bool: Bool? = nil) -> Result {
        guard canAnswer else { return isSolved ? .correct : .failed }
        tries += 1
        slip = number.flatMap { question.slip(for: $0) }
        if question.isCorrect(choice: choice, number: number, bool: bool) {
            phase = .solved(explanation: question.explain)
            return .correct
        }
        if let c = choice { wrongChoices.insert(c) }
        if tries < Self.maxTries {
            phase = .tryAgain(hint: hint, triesLeft: triesLeft)
            return .tryAgain
        }
        // the hint (usually the formula) first, unless the explanation already starts from it
        phase = .failed(solution: question.explain.contains(hint) ? question.explain : "\(hint)\n\(question.explain)")
        return .failed
    }

    /// After a failed version: the same question with new numbers, and three fresh tries.
    public mutating func nextVersion() {
        guard case .failed = phase else { return }
        round += 1
        // three misses: the next version comes with friendlier numbers
        question = original.variant(round: round, seed: seed, level: .easier)
        tries = 0
        wrongChoices = []
        slip = nil
        phase = .answering
    }
}
