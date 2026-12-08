import Foundation

/// Puzzle of the day: one harder, multi-step word problem a day that joins up topics the player has
/// already met (speed with units, acceleration with stopping, and so on). Each puzzle is a number
/// template, so every day and every new version has fresh numbers, and the explanation walks
/// through the steps.
public struct Puzzle: Sendable, Identifiable {
    public let id: String
    public let title: String
    /// The topics it needs: it's offered once every one of them has been started.
    public let concepts: [String]
    let template: Curriculum.Retry
    let tolerance: Double
}

extension Puzzle {
    static func make(_ id: String, _ title: String, _ concepts: [String], vars: [String: [Double]], where w: String? = nil,
                     _ prompt: String, answer: String, unit: String?, hint: String, tolerance: Double = 0.01, explain: String) -> Puzzle {
        Puzzle(id: id, title: title, concepts: concepts,
               template: .init(vars: vars, where: w, prompt: prompt, answer: answer, choices: nil, correct: nil, truth: nil, explain: explain, hint: hint, unit: unit),
               tolerance: tolerance)
    }

    /// Answers to one decimal place accept ±0.1, so rounding at a different step still counts.
    static let oneDP = 0.1

    public static let all: [Puzzle] = [
        // Physics Fundamentals
        make("two-legs", "Two-part trip", ["speed", "units"], vars: ["v1": [40, 100, 10], "t1": [6, 30, 6], "v2": [40, 120, 10], "t2": [6, 30, 6]], where: "v1 != v2",
             "A car drives at {v1} km/h for {t1} minutes, then at {v2} km/h for {t2} minutes. How far does it go altogether?",
             answer: "v1*t1/60+v2*t2/60", unit: "km", hint: "Change the minutes into hours first, then use distance = speed × time for each part.",
             explain: "Minutes to hours: {t1} min = {t1/60} h and {t2} min = {t2/60} h. First part: {v1} × {t1/60} = {v1*t1/60} km. Second part: {v2} × {t2/60} = {v2*t2/60} km. Total: {v1*t1/60+v2*t2/60} km."),
        make("average-trap", "The average-speed trap", ["speed"], vars: ["v": [30, 90, 15], "d": [20, 60, 10]],
             "A kart drives {d} km at {v} km/h, then another {d} km at {2*v} km/h. What is its average speed for the whole trip? (It isn't halfway between!)",
             answer: "4*v/3", unit: "km/h", hint: "Average speed = total distance ÷ total time. Work out the time for each part.",
             explain: "Time for the first part: {d} ÷ {v} ≈ {d/v} h. Second part: {d} ÷ {2*v} ≈ {d/(2*v)} h. It spends longer at the slow speed, so the average is nearer {v}. Average = {2*d} km ÷ {d/v+d/(2*v)} h = {4*v/3} km/h."),
        make("speed-then-stop", "Speed up, then stop", ["acceleration", "stopping"], vars: ["a": [2, 5, 1], "t": [3, 8, 1], "b": [4, 10, 2]],
             "Starting from rest, a car speeds up at {a} m/s² for {t} s. Then it brakes at {b} m/s². How far does it take to stop? (1 decimal place.)",
             answer: "round((a*t)^2/(2*b)*10)/10", unit: "m", hint: "First find the top speed: v = a × t. Then stopping distance = v² ÷ (2 × braking).", tolerance: oneDP,
             explain: "Top speed: v = {a} × {t} = {a*t} m/s. Stopping distance = v² ÷ (2 × {b}) = {(a*t)^2} ÷ {2*b} ≈ {round((a*t)^2/(2*b)*10)/10} m."),
        make("train-minutes", "Metres per second to minutes", ["units", "speed"], vars: ["v": [20, 50, 5], "m": [5, 20, 1]],
             "A train travels at {v} m/s. How many minutes does it take to cover {v*m*60/1000} km?",
             answer: "m", unit: "min", hint: "Turn the kilometres into metres, find the seconds, then turn seconds into minutes.",
             explain: "{v*m*60/1000} km = {v*m*60} m. Time = distance ÷ speed = {v*m*60} ÷ {v} = {m*60} s. Divide by 60: {m} minutes."),
        make("percent-chain", "Up, then down", ["percent"], vars: ["v": [100, 200, 10], "p": [10, 30, 5], "q": [10, 25, 5]],
             "A car's top speed is {v} km/h. An upgrade raises it by {p}%, then rain lowers the new top speed by {q}%. What is its top speed in the rain? (1 decimal place.)",
             answer: "round(v*(1+p/100)*(1-q/100)*10)/10", unit: "km/h", hint: "Do one percentage at a time. The second one is a percentage of the new number.", tolerance: oneDP,
             explain: "Up {p}%: {v} × {1+p/100} = {v*(1+p/100)} km/h. Down {q}%: {v*(1+p/100)} × {1-q/100} ≈ {round(v*(1+p/100)*(1-q/100)*10)/10} km/h. Not {v*(1+(p-q)/100)}: the {q}% is taken from the bigger, upgraded speed."),
        make("graph-area", "Area under the graph", ["graphs"], vars: ["v": [10, 40, 2], "t1": [4, 10, 2], "t2": [5, 20, 5]],
             "On a speed–time graph, a car's speed rises in a straight line from 0 to {v} m/s over {t1} s, then stays at {v} m/s for {t2} s. How far does it travel in total?",
             answer: "v*t1/2+v*t2", unit: "m", hint: "Distance is the area under a speed–time graph: a triangle, then a rectangle.",
             explain: "Triangle: ½ × {t1} × {v} = {v*t1/2} m. Rectangle: {t2} × {v} = {v*t2} m. Total area = {v*t1/2+v*t2} m."),
        make("ledge-jump", "Off the ledge", ["projectile"], vars: ["k": [1, 4, 1], "v": [10, 30, 5]],
             "A car drives straight off a {5*k^2} m high ledge at {v} m/s. Taking g = 10 m/s², how far from the ledge does it land?",
             answer: "v*k", unit: "m", hint: "Falling and moving sideways happen separately. Find the falling time from h = ½gt² first.",
             explain: "Falling: h = ½gt², so {5*k^2} = 5 × t² and t = {k} s. Sideways the speed stays {v} m/s the whole time, so the distance is {v} × {k} = {v*k} m."),
        make("ramp-energy", "Down the ramp", ["energy"], vars: ["h": [5, 45, 5]],
             "A car rolls from rest down a ramp {h} m high. Ignoring friction and taking g = 10 m/s², how fast is it going at the bottom? (1 decimal place.)",
             answer: "round(sqrt(20*h)*10)/10", unit: "m/s", hint: "Height energy turns into movement energy: mgh = ½mv². The mass cancels.", tolerance: oneDP,
             explain: "mgh = ½mv², so v = √(2gh) = √(2 × 10 × {h}) = √{20*h} ≈ {round(sqrt(20*h)*10)/10} m/s. A heavy car and a light one reach the same speed."),
        make("circle-lap", "Round the circle", ["circular"], vars: ["r": [20, 100, 10], "v": [10, 40, 5]],
             "A kart drives around a circular track of radius {r} m at a steady {v} m/s. Using π ≈ 3.14, how long does one lap take? (1 decimal place.)",
             answer: "round(2*3.14*r/v*10)/10", unit: "s", hint: "One lap is the circumference, 2πr. Then time = distance ÷ speed.", tolerance: oneDP,
             explain: "One lap = 2 × 3.14 × {r} = {2*3.14*r} m. Time = {2*3.14*r} ÷ {v} ≈ {round(2*3.14*r/v*10)/10} s."),
        make("lap-average", "The last lap", ["averages"], vars: ["a": [40, 60, 1], "b": [40, 60, 1], "c": [40, 60, 1], "x": [45, 55, 1]],
             where: "(4*x-a-b-c >= 35) * (4*x-a-b-c <= 70)",
             "Your first three lap times are {a} s, {b} s and {c} s. What must your fourth lap be for an average of exactly {x} s over the four laps?",
             answer: "4*x-a-b-c", unit: "s", hint: "An average of {x} over 4 laps means the four laps add up to 4 × {x}.",
             explain: "Four laps averaging {x} s add up to 4 × {x} = {4*x} s. The first three took {a+b+c} s, so the last must be {4*x} − {a+b+c} = {4*x-a-b-c} s."),
        // Algebra 1
        make("kart-hire", "Kart hire", ["alg-equations"], vars: ["a": [5, 20, 1], "b": [2, 6, 1], "n": [3, 15, 1]],
             "Kart hire costs ${a} plus ${b} for every lap. Mia paid ${a+b*n}. How many laps did she drive?",
             answer: "n", unit: "laps", hint: "Write it as an equation: {a} + {b}n = {a+b*n}. Then undo each step.",
             explain: "{a} + {b}n = {a+b*n}. Take {a} from both sides: {b}n = {b*n}. Divide by {b}: n = {n} laps."),
        make("fuel-empty", "Running on empty", ["alg-slope"], vars: ["f": [40, 80, 5], "r": [1, 4, 0.5], "t": [5, 10, 1]], where: "f-r*t > 0",
             "A race car's tank holds {f} litres at the start. After {t} minutes it has {f-r*t} litres left. Using fuel at the same rate, after how many minutes will it be empty?",
             answer: "f/r", unit: "min", hint: "Find the slope (litres used per minute) first, then when the fuel reaches 0.",
             explain: "Slope = ({f-r*t} − {f}) ÷ {t} = −{r} litres per minute, so fuel = {f} − {r}t. Empty when {f} − {r}t = 0: t = {f} ÷ {r} = {f/r} minutes."),
        make("catch-up", "Catching up", ["alg-system-word"], vars: ["va": [20, 40, 2], "vb": [10, 30, 2], "d": [50, 300, 50]], where: "va > vb",
             "Car A is {d} m behind car B. Car A drives at {va} m/s and car B at {vb} m/s. After how many seconds does A catch B?",
             answer: "d/(va-vb)", unit: "s", hint: "Write each car's position: A = {va}t and B = {d} + {vb}t. When are they equal?",
             explain: "A = {va}t and B = {d} + {vb}t. They meet when {va}t = {d} + {vb}t, so {va-vb}t = {d} and t = {d} ÷ {va-vb} = {d/(va-vb)} s."),
        make("doubling", "Going viral", ["alg-exponential"], vars: ["n": [50, 500, 50], "w": [3, 8, 1]],
             "A racing video has {n} views, and its views double every day. How many views will it have after {w} days?",
             answer: "n*2^w", unit: "views", hint: "Each day multiplies by 2, so after {w} days multiply by 2 a total of {w} times.",
             explain: "{n} × 2^{w} = {n} × {2^w} = {n*2^w} views. Doubling grows fast: that's why it's called exponential."),
        make("stunt-landing", "Stunt landing", ["alg-quadratic-solve"], vars: ["v": [10, 40, 5]],
             "A stunt car's height in metres is h = −5t² + {v}t, where t is seconds after take-off. After how many seconds does it land?",
             answer: "v/5", unit: "s", hint: "Landing means h = 0. Factor out t.",
             explain: "Set h = 0: −5t² + {v}t = 0, so t(−5t + {v}) = 0. t = 0 is the take-off; the other answer is t = {v} ÷ 5 = {v/5} s."),
        make("fuel-variation", "Fuel for the trip", ["alg-direct-variation"], vars: ["f": [2, 9, 1], "d": [20, 100, 10], "e": [50, 300, 50]], where: "e != d",
             "The fuel a car uses varies directly with distance. It uses {f} litres for {d} km. How many litres for {e} km?",
             answer: "f*e/d", unit: "L", hint: "Direct variation: fuel = k × distance. Find k from the first trip.",
             explain: "k = {f} ÷ {d} = {f/d} litres per km. For {e} km: {f/d} × {e} = {f*e/d} litres."),
        // Physics Intermediate
        make("braking-force", "Braking force", ["pi-newton", "pi-braking"], vars: ["m": [600, 1200, 100], "F": [3000, 9000, 500], "v": [10, 30, 2]],
             "A {m} kg car moving at {v} m/s brakes with a steady force of {F} N. How far does it take to stop? (1 decimal place.)",
             answer: "round(v^2*m/(2*F)*10)/10", unit: "m", hint: "Find the deceleration with a = F ÷ m first, then use v² ÷ 2a.", tolerance: oneDP,
             explain: "a = F ÷ m = {F} ÷ {m} ≈ {F/m} m/s². Stopping distance = v² ÷ 2a = {v^2} ÷ {2*F/m} ≈ {round(v^2*m/(2*F)*10)/10} m."),
        make("kinetic-energy", "Energy on the move", ["pi-kinetic"], vars: ["m": [500, 1500, 100], "v": [10, 40, 5]],
             "How much kinetic energy does a {m} kg car have at {v} m/s, in kilojoules?",
             answer: "m*v^2/2000", unit: "kJ", hint: "KE = ½mv², which gives joules. 1 kJ = 1000 J.",
             explain: "KE = ½ × {m} × {v}² = {m*v^2/2} J = {m*v^2/2000} kJ. At twice the speed it would be four times as much: {m*v^2/500} kJ."),
        make("sticky-crash", "Bump and stick", ["pi-momentum-conservation"], vars: ["a": [500, 1500, 100], "v": [6, 20, 2], "b": [500, 1500, 100]],
             "A {a} kg car moving at {v} m/s bumps into a stopped {b} kg car, and they move off together. How fast do they move?",
             answer: "a*v/(a+b)", unit: "m/s", hint: "Momentum (mass × velocity) is the same before and after.",
             explain: "Momentum before: {a} × {v} = {a*v} kg m/s. Afterwards it's shared by {a+b} kg: v = {a*v} ÷ {a+b} = {a*v/(a+b)} m/s."),
        make("power-speed", "Top speed from power", ["pi-power"], vars: ["P": [50, 300, 25], "F": [2000, 8000, 500]],
             "At top speed a car's engine gives {P} kW of power while pushing against {F} N of drag. What is its top speed?",
             answer: "P*1000/F", unit: "m/s", hint: "Power = force × speed. Change kW into W first.",
             explain: "{P} kW = {P*1000} W. Speed = power ÷ force = {P*1000} ÷ {F} = {P*1000/F} m/s."),
        make("think-and-brake", "Think, then brake", ["pi-reaction"], vars: ["r": [0.5, 1.5, 0.1], "v": [10, 30, 2], "b": [5, 10, 1]],
             "A driver going {v} m/s sees a hazard. Their reaction time is {r} s, then the car brakes at {b} m/s². What is the total stopping distance? (1 decimal place.)",
             answer: "round((v*r+v^2/(2*b))*10)/10", unit: "m", hint: "Two parts: thinking distance (speed × reaction time), then braking distance (v² ÷ 2a).", tolerance: oneDP,
             explain: "Thinking distance: {v} × {r} = {v*r} m (no braking yet). Braking distance: {v^2} ÷ {2*b} = {v^2/(2*b)} m. Total ≈ {round((v*r+v^2/(2*b))*10)/10} m."),
        make("echo", "Echo off the cliff", ["pi-sound"], vars: ["t": [0.2, 3, 0.2]],
             "You honk the horn facing a cliff and hear the echo {t} s later. Sound travels at 340 m/s. How far away is the cliff?",
             answer: "170*t", unit: "m", hint: "The sound travels to the cliff and back again.",
             explain: "In {t} s sound travels 340 × {t} = {340*t} m. That's there and back, so the cliff is half as far: {170*t} m."),
        // Physics Advanced
        make("suvat", "How fast at the end?", ["pa-kinematics"], vars: ["u": [0, 20, 2], "a": [2, 6, 1], "s": [20, 100, 10]],
             "A car at {u} m/s accelerates at {a} m/s² over {s} m. How fast is it going at the end? (1 decimal place.)",
             answer: "round(sqrt(u^2+2*a*s)*10)/10", unit: "m/s", hint: "There's no time given, so use v² = u² + 2as.", tolerance: oneDP,
             explain: "v² = u² + 2as = {u}² + 2 × {a} × {s} = {u^2+2*a*s}, so v = √{u^2+2*a*s} ≈ {round(sqrt(u^2+2*a*s)*10)/10} m/s."),
        make("fastest-corner", "Fastest safe corner", ["pa-max-corner"], vars: ["mu": [0.6, 1.6, 0.1], "r": [20, 200, 20]],
             "A flat corner has radius {r} m and the tyres' coefficient of friction is {mu}. Using g = 9.8 m/s², what is the fastest safe speed? (1 decimal place.)",
             answer: "round(sqrt(mu*9.8*r)*10)/10", unit: "m/s", hint: "Friction provides the centripetal force: μmg = mv²/r.", tolerance: oneDP,
             explain: "μmg = mv²/r, so the mass cancels and v = √(μgr) = √({mu} × 9.8 × {r}) = √{mu*9.8*r} ≈ {round(sqrt(mu*9.8*r)*10)/10} m/s."),
        make("corner-g", "Feel the g", ["pa-gforce"], vars: ["v": [20, 80, 5], "r": [50, 400, 50]], where: "(v^2/(r*9.8) >= 0.5) * (v^2/(r*9.8) <= 6)",
             "A car takes a corner of radius {r} m at {v} m/s. How many g does the driver feel sideways? (Use g = 9.8 m/s², 1 decimal place.)",
             answer: "round(v^2/(r*9.8)*10)/10", unit: "g", hint: "Centripetal acceleration is v² ÷ r. Then divide by 9.8 to get g.", tolerance: oneDP,
             explain: "a = v² ÷ r = {v^2} ÷ {r} = {v^2/r} m/s². In g: {v^2/r} ÷ 9.8 ≈ {round(v^2/(r*9.8)*10)/10} g."),
        make("straight-up", "Straight up", ["pa-max-height"], vars: ["v": [10, 40, 2]],
             "A ball is launched straight up at {v} m/s. Using g = 9.8 m/s², how high does it go? (1 decimal place.)",
             answer: "round(v^2/19.6*10)/10", unit: "m", hint: "At the top the speed is 0. Use v² = u² − 2gh.", tolerance: oneDP,
             explain: "At the top: 0 = {v}² − 2 × 9.8 × h, so h = {v^2} ÷ 19.6 ≈ {round(v^2/19.6*10)/10} m."),
    ]
}

extension ProgressEngine {
    /// XP for solving the puzzle without a new version, and for finishing it at all.
    public static let puzzleXP = (solved: 20, finished: 8)

    /// Puzzles whose topics the player has all started.
    public func puzzlesAvailable(_ p: PlayerProgress) -> [Puzzle] {
        Puzzle.all.filter { $0.concepts.allSatisfy { p.concepts[$0] != nil } }
    }

    /// Today's puzzle: the same all day, picked from the current course's puzzles when there are
    /// any, otherwise from any course. nil until a puzzle's topics have been met.
    public func todaysPuzzle(_ p: PlayerProgress, subject: String, now: Date) -> Puzzle? {
        let open = puzzlesAvailable(p)
        let inCourse = open.filter { $0.concepts.allSatisfy { self.subject(ofConcept: $0) == subject } }
        let pool = inCourse.isEmpty ? open : inCourse
        guard !pool.isEmpty else { return nil }
        let seed = ("puzzle" + dayKey(now)).utf8.reduce(UInt64(0xcbf2_9ce4_8422_2325)) { ($0 ^ UInt64($1)) &* 0x100_0000_01b3 }
        return pool[Int(seed % UInt64(pool.count))]
    }

    /// The puzzle as a question with today's numbers. Missing three times brings new numbers.
    public func puzzleQuestion(_ puzzle: Puzzle, now: Date, progress: PlayerProgress? = nil) -> Curriculum.Question {
        let seed = ("puzzle" + dayKey(now) + puzzle.id).utf8.reduce(UInt64(0xcbf2_9ce4_8422_2325)) { ($0 ^ UInt64($1)) &* 0x100_0000_01b3 }
        let base = Curriculum.Question(id: "puzzle-\(puzzle.id)", type: .numeric, prompt: "", choices: nil, correct: nil, value: nil,
                                       tolerance: puzzle.tolerance, unit: puzzle.template.unit, truth: nil, explain: "", hint: nil,
                                       retries: [puzzle.template], measure: nil)
        // a puzzle is as friendly as its hardest topic allows
        let levels = progress.map { p in puzzle.concepts.map { numberLevel(p, concept: $0) } } ?? []
        let level: NumberLevel = levels.contains(.easier) ? .easier : (!levels.isEmpty && levels.allSatisfy { $0 == .harder }) ? .harder : .standard
        var q = base.variant(round: 1, seed: seed, level: level)
        q.id = base.id
        q.retries = [puzzle.template]
        return q
    }

    public func puzzleDone(_ p: PlayerProgress, now: Date) -> Bool { p.puzzleDay == dayKey(now) }

    /// Today's puzzle finished: more XP when it was solved without needing new numbers.
    @discardableResult
    public func completePuzzle(_ p: inout PlayerProgress, solved: Bool, now: Date) -> Reward {
        p.puzzleDay = dayKey(now)
        if solved { p.puzzlesSolved = (p.puzzlesSolved ?? 0) + 1 }
        let xp = solved ? Self.puzzleXP.solved : Self.puzzleXP.finished
        let (goal, freeze) = awardXP(&p, xp: xp, now: now)
        return Reward(xp: xp, streakExtended: bumpStreak(&p, now: now), masteryUp: false, goalReached: goal, freezeEarned: freeze)
    }
}
