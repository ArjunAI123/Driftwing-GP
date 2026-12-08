import Foundation

/// "Try it" in the Formula Book: a formula with a slider for each quantity, worked through live, plus
/// one thing to notice (double the speed and the stopping distance goes up four times).
public struct Explorer: Sendable, Identifiable {
    public struct Input: Sendable, Identifiable {
        public let symbol: String
        public let name: String
        public let unit: String
        public let range: ClosedRange<Double>
        public let step: Double
        public let start: Double
        public var id: String { symbol }
    }
    /// The topic whose Formula Book page shows it.
    public let concept: String
    public let title: String
    public let inputs: [Input]
    /// The working with today's numbers, e.g. "d = {v} × {t} = {v*t} m".
    public let working: String
    /// The answer on its own, for the big number: an expression over the inputs.
    public let result: String
    public let resultName: String
    public let resultUnit: String
    /// Something to try with the sliders.
    public let notice: String
    public var id: String { concept }

    /// The big number, or nil when the inputs make no sense (dividing by zero).
    public func value(_ env: [String: Double]) -> Double? { Expr.eval(result, env).flatMap { $0.isFinite ? $0 : nil } }
    /// The working line filled in, or nil when the inputs make no sense.
    public func filled(_ env: [String: Double]) -> String? { value(env) == nil ? nil : Expr.fill(working, env) }
    public var startValues: [String: Double] { Dictionary(uniqueKeysWithValues: inputs.map { ($0.symbol, $0.start) }) }
}

extension Explorer {
    static func i(_ s: String, _ n: String, _ u: String, _ lo: Double, _ hi: Double, step: Double = 1, _ start: Double) -> Input {
        Input(symbol: s, name: n, unit: u, range: lo...hi, step: step, start: start)
    }

    public static let all: [Explorer] = [
        Explorer(concept: "speed", title: "Distance from speed and time", inputs: [i("v", "speed", "m/s", 0, 80, 20), i("t", "time", "s", 0, 60, 10)],
                 working: "d = v × t = {v} × {t} = {v*t} m", result: "v*t", resultName: "distance", resultUnit: "m",
                 notice: "Double the time and the distance doubles too."),
        Explorer(concept: "units", title: "m/s into km/h", inputs: [i("v", "speed", "m/s", 0, 100, 25)],
                 working: "{v} m/s × 3.6 = {v*3.6} km/h", result: "v*3.6", resultName: "speed", resultUnit: "km/h",
                 notice: "Why 3.6? There are 3600 seconds in an hour and 1000 metres in a kilometre: 3600 ÷ 1000 = 3.6."),
        Explorer(concept: "acceleration", title: "Acceleration", inputs: [i("dv", "change in speed", "m/s", 0, 60, 30), i("t", "time", "s", 1, 20, 6)],
                 working: "a = Δv ÷ t = {dv} ÷ {t} = {dv/t} m/s²", result: "dv/t", resultName: "acceleration", resultUnit: "m/s²",
                 notice: "Take longer to reach the same speed and the acceleration is smaller."),
        Explorer(concept: "stopping", title: "Braking distance", inputs: [i("v", "speed", "m/s", 0, 60, 20), i("b", "braking", "m/s²", 2, 12, 8)],
                 working: "d = v² ÷ 2b = {v}² ÷ (2 × {b}) = {v^2/(2*b)} m", result: "v^2/(2*b)", resultName: "braking distance", resultUnit: "m",
                 notice: "Double the speed and the braking distance goes up four times, because the speed is squared."),
        Explorer(concept: "gravity", title: "Falling time", inputs: [i("h", "height", "m", 1, 100, 20)],
                 working: "t = √(2h ÷ g) = √(2 × {h} ÷ 9.8) = {sqrt(2*h/9.8)} s", result: "sqrt(2*h/9.8)", resultName: "time to fall", resultUnit: "s",
                 notice: "Four times the height only doubles the falling time."),
        Explorer(concept: "projectile", title: "How far a jump goes", inputs: [i("v", "speed off the ramp", "m/s", 0, 50, 20), i("h", "drop", "m", 1, 50, 5)],
                 working: "t = √(2 × {h} ÷ 9.8) = {sqrt(2*h/9.8)} s,  d = {v} × {sqrt(2*h/9.8)} = {v*sqrt(2*h/9.8)} m", result: "v*sqrt(2*h/9.8)",
                 resultName: "distance", resultUnit: "m", notice: "Speed doesn't change the falling time at all: only the drop does."),
        Explorer(concept: "energy", title: "Speed at the bottom of a hill", inputs: [i("h", "height", "m", 0, 80, 20)],
                 working: "v = √(2gh) = √(2 × 9.8 × {h}) = {sqrt(2*9.8*h)} m/s", result: "sqrt(2*9.8*h)", resultName: "speed", resultUnit: "m/s",
                 notice: "There's no mass in it: a truck and a kart reach the same speed (without friction)."),
        Explorer(concept: "circular", title: "Turning acceleration", inputs: [i("v", "speed", "m/s", 0, 60, 20), i("r", "radius", "m", 5, 200, 50)],
                 working: "a = v² ÷ r = {v}² ÷ {r} = {v^2/r} m/s²", result: "v^2/r", resultName: "acceleration", resultUnit: "m/s²",
                 notice: "A tighter corner (smaller r) needs more grip at the same speed."),
        Explorer(concept: "percent", title: "Percentage of a number", inputs: [i("p", "percentage", "%", 0, 100, 25), i("x", "number", "", 0, 400, 200)],
                 working: "{p}% of {x} = {p} ÷ 100 × {x} = {p*x/100}", result: "p*x/100", resultName: "result", resultUnit: "",
                 notice: "50% is a half, 25% a quarter, 10% a tenth."),
        Explorer(concept: "pi-newton", title: "Newton's second law", inputs: [i("F", "force", "N", 0, 10000, step: 100, 4000), i("m", "mass", "kg", 100, 2000, step: 50, 800)],
                 working: "a = F ÷ m = {F} ÷ {m} = {F/m} m/s²", result: "F/m", resultName: "acceleration", resultUnit: "m/s²",
                 notice: "The same push gives a lighter car more acceleration."),
        Explorer(concept: "pi-kinetic", title: "Kinetic energy", inputs: [i("m", "mass", "kg", 100, 2000, step: 50, 800), i("v", "speed", "m/s", 0, 60, 20)],
                 working: "KE = ½mv² = ½ × {m} × {v}² = {m*v^2/2} J", result: "m*v^2/2", resultName: "kinetic energy", resultUnit: "J",
                 notice: "Double the mass: double the energy. Double the speed: four times the energy."),
        Explorer(concept: "pi-momentum", title: "Momentum", inputs: [i("m", "mass", "kg", 100, 2000, step: 50, 800), i("v", "speed", "m/s", 0, 60, 20)],
                 working: "p = mv = {m} × {v} = {m*v} kg m/s", result: "m*v", resultName: "momentum", resultUnit: "kg m/s",
                 notice: "A slow truck can have more momentum than a fast kart."),
        Explorer(concept: "pi-power", title: "Power", inputs: [i("F", "force", "N", 0, 8000, step: 100, 3000), i("v", "speed", "m/s", 0, 90, 30)],
                 working: "P = F × v = {F} × {v} = {F*v} W = {F*v/1000} kW", result: "F*v/1000", resultName: "power", resultUnit: "kW",
                 notice: "Going faster against the same drag takes more power."),
        Explorer(concept: "pi-reaction", title: "Thinking distance", inputs: [i("v", "speed", "m/s", 0, 40, 20), i("r", "reaction time", "s", 0.2, 2, step: 0.1, 0.7)],
                 working: "d = v × t = {v} × {r} = {v*r} m before braking even starts", result: "v*r", resultName: "thinking distance", resultUnit: "m",
                 notice: "Tired or distracted drivers react more slowly, so the car travels further first."),
        Explorer(concept: "pa-max-corner", title: "Fastest safe corner", inputs: [i("mu", "grip μ", "", 0.1, 2, step: 0.1, 1), i("r", "radius", "m", 10, 300, step: 10, 100)],
                 working: "v = √(μgr) = √({mu} × 9.8 × {r}) = {sqrt(mu*9.8*r)} m/s", result: "sqrt(mu*9.8*r)", resultName: "top corner speed", resultUnit: "m/s",
                 notice: "Ice has μ around 0.1, a dry road around 1. Try both."),
        Explorer(concept: "pa-gforce", title: "g-force in a corner", inputs: [i("v", "speed", "m/s", 0, 90, 40), i("r", "radius", "m", 10, 400, step: 10, 150)],
                 working: "v² ÷ r = {v^2/r} m/s² = {v^2/r} ÷ 9.8 = {v^2/(r*9.8)} g", result: "v^2/(r*9.8)", resultName: "sideways force", resultUnit: "g",
                 notice: "Racing drivers feel 4 to 6 g in fast corners."),
        Explorer(concept: "alg-slope", title: "A straight line", inputs: [i("m", "slope", "", -5, 5, step: 0.5, 2), i("b", "starting value", "", -10, 10, 1), i("x", "x", "", 0, 10, 3)],
                 working: "y = mx + b = {m} × {x} + {b} = {m*x+b}", result: "m*x+b", resultName: "y", resultUnit: "",
                 notice: "Each step of 1 in x changes y by the slope."),
        Explorer(concept: "alg-exponential", title: "Doubling", inputs: [i("a", "start", "", 1, 100, 10), i("n", "doublings", "", 0, 15, 5)],
                 working: "a × 2ⁿ = {a} × 2^{n} = {a} × {2^n} = {a*2^n}", result: "a*2^n", resultName: "after doubling", resultUnit: "",
                 notice: "Ten doublings is more than a thousand times bigger."),
    ]

    public static func forConcept(_ c: String) -> Explorer? { all.first { $0.concept == c } }
}
