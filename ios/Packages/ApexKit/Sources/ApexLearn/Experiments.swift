import Foundation

/// The Lab's experiment bench: set the numbers, predict what will happen, then run it and compare.
/// Each run is sampled frame by frame from the equations of motion, so the car on screen moves the
/// way the physics says and finishes exactly where the formula on the result card says.
public struct Experiment: Sendable, Identifiable {
    public enum Kind: String, Sendable, CaseIterable { case jump, braking, hill, corner }
    public let kind: Kind
    public let title: String
    public let icon: String
    /// What to predict, filled from the inputs, e.g. "How far from the ledge will it land?".
    public let question: String
    public let inputs: [Explorer.Input]
    /// The unit of the prediction; nil for a yes/no prediction.
    public let predictUnit: String?
    /// The formula with the run's numbers, e.g. "d = v × √(2h ÷ g) = …".
    public let working: String
    /// What to notice once it has run.
    public let lesson: String
    public var id: String { kind.rawValue }
    public var isYesNo: Bool { predictUnit == nil }
    public var startValues: [String: Double] { Dictionary(uniqueKeysWithValues: inputs.map { ($0.symbol, $0.start) }) }
}

/// One frame of a run: position in metres (side view: x along, y up; corner: top view) and speed.
public struct ExperimentSample: Sendable, Equatable {
    public let t: Double
    public let x: Double
    public let y: Double
    public let v: Double
}

public struct ExperimentRun: Sendable {
    public let samples: [ExperimentSample]
    /// The measured answer: landing distance, stopping distance or speed at the bottom (m or m/s);
    /// for the corner, the fastest speed that grips.
    public let measured: Double
    /// Corner only: whether the car made it round.
    public let madeIt: Bool?
    public var duration: Double { samples.last?.t ?? 0 }
}

extension Experiment {
    static func i(_ s: String, _ n: String, _ u: String, _ lo: Double, _ hi: Double, step: Double = 1, _ start: Double) -> Explorer.Input {
        Explorer.Input(symbol: s, name: n, unit: u, range: lo...hi, step: step, start: start)
    }

    public static let all: [Experiment] = [
        Experiment(kind: .jump, title: "Ledge jump", icon: "arrow.down.right", question: "How far from the ledge will the car land?",
                   inputs: [i("v", "speed off the ledge", "m/s", 5, 40, 20), i("h", "ledge height", "m", 2, 40, 10), i("g", "gravity", "m/s²", 1.6, 24, step: 0.1, 9.8)],
                   predictUnit: "m", working: "t = √(2h ÷ g) = √(2 × {h} ÷ {g}) = {sqrt(2*h/g)} s,  d = v × t = {v} × {sqrt(2*h/g)} = {v*sqrt(2*h/g)} m",
                   lesson: "Falling and moving forward happen separately: the speed only changes how far, never how long it falls."),
        Experiment(kind: .braking, title: "Braking", icon: "stop.circle", question: "How far will the car go before it stops?",
                   inputs: [i("v", "starting speed", "m/s", 5, 40, 20), i("b", "braking", "m/s²", 2, 10, 8)],
                   predictUnit: "m", working: "d = v² ÷ 2b = {v}² ÷ (2 × {b}) = {v^2/(2*b)} m",
                   lesson: "Try doubling the speed: the stopping distance goes up four times."),
        Experiment(kind: .hill, title: "Hill roll", icon: "mountain.2", question: "How fast will the car be going at the bottom?",
                   inputs: [i("h", "hill height", "m", 1, 50, 20), i("m", "car mass", "kg", 200, 2000, step: 100, 800)],
                   predictUnit: "m/s", working: "½mv² = mgh, so v = √(2gh) = √(2 × 9.8 × {h}) = {sqrt(2*9.8*h)} m/s",
                   lesson: "Change the mass and run it again: the speed at the bottom doesn't change (with no friction)."),
        Experiment(kind: .corner, title: "Corner", icon: "arrow.turn.up.right", question: "Will the car make it round the corner?",
                   inputs: [i("v", "speed", "m/s", 5, 40, 20), i("r", "corner radius", "m", 10, 100, step: 5, 40), i("mu", "tyre grip μ", "", 0.1, 1.5, step: 0.1, 1)],
                   predictUnit: nil, working: "fastest safe speed = √(μgr) = √({mu} × 9.8 × {r}) = {sqrt(mu*9.8*r)} m/s",
                   lesson: "Grip has to supply the turning force mv²/r. Too fast, too tight or too slippery and the car slides wide."),
    ]

    public static func of(_ k: Kind) -> Experiment { all.first { $0.kind == k }! }

    /// The answer from the formula (for the corner, the fastest safe speed).
    public func formula(_ env: [String: Double]) -> Double {
        let g = 9.8
        switch kind {
        case .jump: return (env["v"] ?? 0) * (2 * (env["h"] ?? 0) / (env["g"] ?? g)).squareRoot()
        case .braking: return pow(env["v"] ?? 0, 2) / (2 * (env["b"] ?? 1))
        case .hill: return (2 * g * (env["h"] ?? 0)).squareRoot()
        case .corner: return ((env["mu"] ?? 1) * g * (env["r"] ?? 1)).squareRoot()
        }
    }

    /// Samples the motion every 1/60 s from the equations of motion (so what's drawn lands exactly
    /// where the formula says), finishing on the exact moment it lands, stops or reaches the bottom.
    public func simulate(_ env: [String: Double]) -> ExperimentRun {
        let dt = 1.0 / 60
        var out: [ExperimentSample] = []
        func times(_ end: Double) -> [Double] { stride(from: 0, to: end, by: dt).map { $0 } + [end] }
        switch kind {
        case .jump:
            let v = env["v"] ?? 20, h = env["h"] ?? 10, g = env["g"] ?? 9.8
            let runUp = 0.8, fall = (2 * h / g).squareRoot()
            for t in times(runUp + fall) {
                if t < runUp { out.append(.init(t: t, x: -v * (runUp - t), y: h, v: v)) }
                else { let f = t - runUp; out.append(.init(t: t, x: v * f, y: max(0, h - g * f * f / 2), v: (v * v + g * g * f * f).squareRoot())) }
            }
            return ExperimentRun(samples: out, measured: v * fall, madeIt: nil)
        case .braking:
            let v0 = env["v"] ?? 20, b = env["b"] ?? 8
            let stop = v0 / b
            for t in times(stop) { out.append(.init(t: t, x: v0 * t - b * t * t / 2, y: 0, v: max(0, v0 - b * t))) }
            return ExperimentRun(samples: out, measured: v0 * v0 / (2 * b), madeIt: nil)
        case .hill:
            // a straight 30° slope with no friction, then the flat; mass is carried along but nothing
            // depends on it, which is the point
            let h = env["h"] ?? 20, g = 9.8, angle = Double.pi / 6
            let a = g * sin(angle), length = h / sin(angle), down = (2 * length / a).squareRoot()
            let vBottom = a * down
            for t in times(down + 1) {
                if t <= down { let s = a * t * t / 2; out.append(.init(t: t, x: s * cos(angle), y: h - s * sin(angle), v: a * t)) }
                else { out.append(.init(t: t, x: length * cos(angle) + vBottom * (t - down), y: 0, v: vBottom)) }
            }
            return ExperimentRun(samples: out, measured: vBottom, madeIt: nil)
        case .corner:
            // top view: a quarter circle of radius r turning left from heading +y; if v²/r is more than
            // the grip can give (μg), the car slides out along the tangent
            let v = env["v"] ?? 20, r = env["r"] ?? 40, mu = env["mu"] ?? 1, g = 9.8
            let grips = v * v / r <= mu * g + 1e-9
            let approach = 0.6, w = v / r
            // gripping: the whole quarter turn; sliding: it holds the line for a few degrees first
            let turn = grips ? Double.pi / 2 : (mu * g * r / (v * v)) * 0.35
            let arc = turn / w, after = grips ? 0.6 : 1.4
            for t in times(approach + arc + after) {
                if t < approach { out.append(.init(t: t, x: r, y: -v * (approach - t), v: v)) }
                else if t < approach + arc { let th = w * (t - approach); out.append(.init(t: t, x: r * cos(th), y: r * sin(th), v: v)) }
                else {
                    let d = v * (t - approach - arc)
                    out.append(.init(t: t, x: r * cos(turn) - sin(turn) * d, y: r * sin(turn) + cos(turn) * d, v: v))
                }
            }
            return ExperimentRun(samples: out, measured: (mu * g * r).squareRoot(), madeIt: grips)
        }
    }

    /// How good a numeric prediction was: within 10% is great, within 25% close.
    public enum Verdict: String, Sendable { case great, close, off }
    public static func verdict(predicted: Double, measured: Double) -> Verdict {
        let err = abs(predicted - measured) / max(abs(measured), 1e-9)
        return err <= 0.10 ? .great : err <= 0.25 ? .close : .off
    }
}

extension ProgressEngine {
    /// Good predictions (within 10%, or a right yes/no) that earn XP each day.
    public static let experimentXPPerDay = 5
    public static let experimentXP = 3

    /// Records a run. Returns the XP given (0 once today's allowance is used).
    @discardableResult
    public func recordExperiment(_ p: inout PlayerProgress, good: Bool, now: Date) -> Int {
        p.experimentsRun = (p.experimentsRun ?? 0) + 1
        guard good else { return 0 }
        p.goodPredictions = (p.goodPredictions ?? 0) + 1
        let day = dayKey(now)
        if p.experimentDay != day { p.experimentDay = day; p.experimentXPToday = 0 }
        guard (p.experimentXPToday ?? 0) < Self.experimentXPPerDay else { return 0 }
        p.experimentXPToday = (p.experimentXPToday ?? 0) + 1
        _ = awardXP(&p, xp: Self.experimentXP, now: now)
        return Self.experimentXP
    }
}
