import Foundation

/// Pit Stop Sprint: a 60-second round of quick mental physics (unit changes, speed, distance,
/// time, acceleration, force) with four choices each. Right answers score; a wrong one costs a few
/// seconds. The wrong choices are the usual slips (×2, ×3.6, flipped), so a fast guess is a trap.
public struct SprintQuestion: Sendable, Equatable, Identifiable {
    public let id: Int
    public let prompt: String
    public let choices: [String]
    public let correct: Int
    /// What the question practises, for the end-of-round summary ("speed", "km/h ↔ m/s").
    public let skill: String
    /// The working, shown when the player misses it.
    public let working: String
}

public struct Sprint: Sendable {
    public static let seconds: Double = 60
    /// Seconds taken off the clock for a wrong answer.
    public static let penalty: Double = 3
    /// XP for a round: 2 per point, at most this much, once a day.
    public static let maxXP = 20

    /// The families of question, each opened by a topic on the path.
    public enum Kind: String, Sendable, CaseIterable {
        case units, speed, acceleration, force, weight, energy
        /// The topics that open this kind (any one of them).
        public var concepts: [String] {
            switch self {
            case .units: return ["units", "speed", "measurement"]
            case .speed: return ["speed", "pa-kinematics"]
            case .acceleration: return ["acceleration", "pa-kinematics", "pi-newton"]
            case .force: return ["pi-newton", "forces-basics", "balanced-forces", "mass-weight"]
            case .weight: return ["mass-weight", "gravity"]
            case .energy: return ["energy", "pi-kinetic", "energy-stores"]
            }
        }
        public var title: String {
            switch self { case .units: return "units"; case .speed: return "speed"; case .acceleration: return "acceleration"; case .force: return "forces"; case .weight: return "weight"; case .energy: return "energy" }
        }
    }

    /// The kinds a player has met (started a topic for); speed and units when nothing matches yet.
    public static func kinds(met concepts: Set<String>) -> [Kind] {
        let open = Kind.allCases.filter { $0.concepts.contains(where: concepts.contains) }
        return open.isEmpty ? [.units, .speed] : open
    }

    public private(set) var rng: SplitMix64
    public private(set) var next = 0
    public let kinds: [Kind]

    public init(seed: UInt64, kinds: [Kind] = Kind.allCases) {
        rng = SplitMix64(seed: seed ^ 0x51_9e1d)
        self.kinds = kinds.isEmpty ? Kind.allCases : kinds
    }

    private mutating func pick<T>(_ xs: [T]) -> T { xs[Int(rng.next() % UInt64(xs.count))] }

    /// The next question. Kinds rotate at random; numbers stay friendly enough for mental maths.
    public mutating func question() -> SprintQuestion {
        defer { next += 1 }
        // each kind's question styles: units 0, 1, 7; speed 2, 3, 4; acceleration 5; force 6
        let styles = kinds.flatMap { k -> [Int] in
            switch k { case .units: return [0, 1, 7]; case .speed: return [2, 3, 4]; case .acceleration: return [5, 5]; case .force: return [6, 6]; case .weight: return [8, 8]; case .energy: return [9, 9] }
        }
        let kind = pick(styles)
        let f = Expr.format
        switch kind {
        case 0:
            let ms = pick([5.0, 10, 15, 20, 25, 30, 35, 40])
            let kmh = ms * 3.6
            return make("\(f(ms)) m/s is how many km/h?", kmh, "km/h", traps: [ms / 3.6, ms * 3.6 * 2, ms * 36], skill: "m/s → km/h", working: "× 3.6: \(f(ms)) × 3.6 = \(f(kmh)) km/h")
        case 1:
            let ms = pick([5.0, 10, 15, 20, 25, 30])
            let kmh = ms * 3.6
            return make("\(f(kmh)) km/h is how many m/s?", ms, "m/s", traps: [kmh * 3.6, ms * 2, ms / 2], skill: "km/h → m/s", working: "÷ 3.6: \(f(kmh)) ÷ 3.6 = \(f(ms)) m/s")
        case 2:
            let v = pick([4.0, 5, 6, 8, 10, 12, 15, 20, 25]), t = pick([2.0, 3, 4, 5, 10])
            let d = v * t
            return make("\(f(d)) m in \(f(t)) s. Speed?", v, "m/s", traps: [d * t, t / d * 100, v * 2], skill: "speed = d ÷ t", working: "speed = distance ÷ time = \(f(d)) ÷ \(f(t)) = \(f(v)) m/s")
        case 3:
            let v = pick([3.0, 4, 5, 6, 8, 10, 12, 20]), t = pick([2.0, 3, 4, 5, 6, 10])
            let d = v * t
            return make("\(f(v)) m/s for \(f(t)) s. Distance?", d, "m", traps: [v + t, d * 2, d / 2], skill: "distance = v × t", working: "distance = speed × time = \(f(v)) × \(f(t)) = \(f(d)) m")
        case 4:
            let v = pick([2.0, 4, 5, 8, 10, 20, 25]), t = pick([2.0, 3, 4, 5, 6, 8])
            let d = v * t
            return make("\(f(d)) m at \(f(v)) m/s. Time?", t, "s", traps: [d * v, t * 2, d - v], skill: "time = d ÷ v", working: "time = distance ÷ speed = \(f(d)) ÷ \(f(v)) = \(f(t)) s")
        case 5:
            let a = pick([2.0, 3, 4, 5, 6, 8]), t = pick([2.0, 3, 4, 5])
            let dv = a * t
            return make("0 to \(f(dv)) m/s in \(f(t)) s. Acceleration?", a, "m/s²", traps: [dv * t, a * 2, dv + t], skill: "a = Δv ÷ t", working: "a = change in speed ÷ time = \(f(dv)) ÷ \(f(t)) = \(f(a)) m/s²")
        case 6:
            let m = pick([2.0, 4, 5, 10, 20, 50]), a = pick([2.0, 3, 4, 5, 10])
            let force = m * a
            return make("\(f(m)) kg, accelerating at \(f(a)) m/s². Force?", force, "N", traps: [m + a, force * 2, m / a], skill: "F = m × a", working: "force = mass × acceleration = \(f(m)) × \(f(a)) = \(f(force)) N")
        case 8:
            let m = pick([2.0, 5, 10, 20, 50, 60, 80]), g = 10.0
            let w = m * g
            return make("Weight of \(f(m)) kg on Earth (g = 10 N/kg)?", w, "N", traps: [m, w * 10, m + g], skill: "W = m × g", working: "weight = mass × g = \(f(m)) × 10 = \(f(w)) N")
        case 9:
            let m = pick([2.0, 4, 10, 20]), v = pick([2.0, 3, 4, 10])
            let ke = 0.5 * m * v * v
            return make("\(f(m)) kg moving at \(f(v)) m/s. Kinetic energy?", ke, "J", traps: [m * v * v, 0.5 * m * v, m * v], skill: "KE = ½ m v²", working: "KE = ½ × \(f(m)) × \(f(v))² = \(f(ke)) J")
        default:
            let mins = pick([2.0, 3, 4, 5, 6, 10, 1.5, 2.5])
            let s = mins * 60
            return make("\(f(mins)) minutes is how many seconds?", s, "s", traps: [mins * 100, s / 2, mins * 6], skill: "minutes → seconds", working: "× 60: \(f(mins)) × 60 = \(f(s)) s")
        }
    }

    private mutating func make(_ prompt: String, _ answer: Double, _ unit: String, traps: [Double], skill: String, working: String) -> SprintQuestion {
        var values = [answer]
        // the planned slips first, then near misses until there are four different, sensible values
        var extras = traps + [answer + 1, answer - 1, answer * 10, answer + 5, answer * 1.5, answer + 2]
        while values.count < 4, !extras.isEmpty {
            let v = extras.removeFirst()
            if v > 0, v.isFinite, Expr.isClean(v), !values.contains(where: { abs($0 - v) < 1e-6 }) { values.append(v) }
        }
        var order = Array(values.indices)
        for i in stride(from: order.count - 1, to: 0, by: -1) { order.swapAt(i, Int(rng.next() % UInt64(i + 1))) }
        let choices = order.map { "\(Expr.format(values[$0])) \(unit)" }
        return SprintQuestion(id: next, prompt: prompt, choices: choices, correct: order.firstIndex(of: 0)!, skill: skill, working: working)
    }
}

/// One Sprint round as it's played: the clock, the score and the run of right answers.
public struct SprintRound: Sendable {
    public private(set) var sprint: Sprint
    public private(set) var question: SprintQuestion
    public private(set) var score = 0
    public private(set) var answered = 0
    public private(set) var combo = 0
    public private(set) var bestCombo = 0
    /// Seconds lost to wrong answers so far.
    public private(set) var penalties: Double = 0
    /// Skills missed this round, most recent last, without repeats.
    public private(set) var missed: [String] = []
    /// The last miss, to show its working briefly.
    public private(set) var lastMiss: SprintQuestion?

    /// Seconds on the clock at the start (tests use a shorter round).
    public let length: Double

    public init(seed: UInt64, length: Double = Sprint.seconds, kinds: [Sprint.Kind] = Sprint.Kind.allCases) {
        self.length = length
        var s = Sprint(seed: seed, kinds: kinds)
        question = s.question()
        sprint = s
    }

    public func timeLeft(elapsed: Double) -> Double { max(0, length - penalties - elapsed) }
    public func over(elapsed: Double) -> Bool { timeLeft(elapsed: elapsed) <= 0 }

    /// Every fifth right answer in a row is worth a bonus point.
    @discardableResult
    public mutating func answer(_ choice: Int) -> Bool {
        answered += 1
        let right = choice == question.correct
        if right {
            combo += 1
            bestCombo = max(bestCombo, combo)
            score += combo % 5 == 0 ? 2 : 1
            lastMiss = nil
        } else {
            combo = 0
            penalties += Sprint.penalty
            missed.removeAll { $0 == question.skill }
            missed.append(question.skill)
            lastMiss = question
        }
        question = sprint.question()
        return right
    }
}

extension ProgressEngine {
    /// The Sprint question kinds this player has met on the path.
    public func sprintKinds(_ p: PlayerProgress) -> [Sprint.Kind] { Sprint.kinds(met: Set(p.concepts.keys)) }

    public func sprintPlayedToday(_ p: PlayerProgress, now: Date) -> Bool { p.sprintDay == dayKey(now) }

    /// A finished round: a new best is kept, and the first round each day earns XP (2 per point).
    @discardableResult
    public func completeSprint(_ p: inout PlayerProgress, score: Int, now: Date) -> (reward: Reward, newBest: Bool) {
        let newBest = score > (p.sprintBest ?? 0)
        if newBest { p.sprintBest = score }
        p.sprintRounds = (p.sprintRounds ?? 0) + 1
        let first = p.sprintDay != dayKey(now)
        p.sprintDay = dayKey(now)
        let xp = first ? min(Sprint.maxXP, score * 2) : 0
        let (goal, freeze) = xp > 0 ? awardXP(&p, xp: xp, now: now) : (false, false)
        let streak = score > 0 ? bumpStreak(&p, now: now) : false
        return (Reward(xp: xp, streakExtended: streak, masteryUp: false, goalReached: goal, freezeEarned: freeze), newBest)
    }
}
