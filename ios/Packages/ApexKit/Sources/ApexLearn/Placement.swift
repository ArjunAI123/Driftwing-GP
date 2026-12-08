import Foundation

/// "Not sure where to start?": an age question and six quick questions, from easy physics up to
/// algebra and harder physics, then a suggested course. Ages cap how far up it suggests, so a
/// strong 9-year-old still starts with the course written for their age.
public enum Placement {
    public enum Age: String, CaseIterable, Sendable { case young = "8 to 10", middle = "11 or 12", older = "13 or 14" }

    public struct Question: Sendable, Identifiable {
        public enum Skill: Sendable { case physicsBasic, physicsMiddle, physicsHard, algebra }
        public let id: String
        public let prompt: String
        public let choices: [String]
        public let correct: Int
        public let skill: Skill
    }

    public static let questions: [Question] = [
        Question(id: "p1", prompt: "A car drives 100 m in 10 s. How fast is it going?", choices: ["1 m/s", "10 m/s", "110 m/s", "1,000 m/s"], correct: 1, skill: .physicsBasic),
        Question(id: "p2", prompt: "Which of these is a speed?", choices: ["40 metres", "40 seconds", "40 m/s", "40 laps"], correct: 2, skill: .physicsBasic),
        Question(id: "p3", prompt: "A 2 kg cart speeds up at 3 m/s². What force pushes it? (F = m × a)", choices: ["1.5 N", "5 N", "6 N", "9 N"], correct: 2, skill: .physicsMiddle),
        Question(id: "a1", prompt: "Solve: 3x + 4 = 19", choices: ["x = 3", "x = 5", "x = 7", "x = 15"], correct: 1, skill: .algebra),
        Question(id: "a2", prompt: "What is the slope of the line through (1, 2) and (3, 8)?", choices: ["2", "3", "4", "6"], correct: 1, skill: .algebra),
        Question(id: "p4", prompt: "From rest, a car speeds up at 2 m/s² for 25 m. How fast is it then? (v² = 2as)", choices: ["5 m/s", "10 m/s", "50 m/s", "100 m/s"], correct: 1, skill: .physicsHard),
    ]

    public struct Result: Sendable, Equatable {
        /// The course to start.
        public let subject: String
        /// Another course that would also suit (Algebra 1 when the algebra was right).
        public let alsoGood: String?
        public let reason: String
    }

    /// The suggestion from the age band and which questions (by id) were answered right.
    public static func recommend(age: Age, right: Set<String>) -> Result {
        let basic = right.contains("p1") && right.contains("p2")
        var level = 1
        if basic && right.contains("p3") { level = right.contains("p4") ? 3 : 2 }
        let cap = age == .young ? 1 : age == .middle ? 2 : 3
        let capped = min(level, cap)
        let physics = ["physics-fundamentals", "physics-intermediate", "physics-advanced"][capped - 1]
        let algebraReady = age != .young && right.contains("a1") && right.contains("a2")
        let reason: String
        switch capped {
        case 3: reason = "You handled forces and v² = 2as, so Physics Advanced will stretch you."
        case 2: reason = level > capped ? "You're ahead for your age! Physics Intermediate is written for you, with harder ideas coming later."
                                         : "You know speed and F = m × a, so Physics Intermediate builds on that."
        default: reason = level > capped ? "You're ahead for your age! Physics Fundamentals is written for ages 8 to 11 and moves quickly."
                                         : "Physics Fundamentals starts with speed and units and builds up from there."
        }
        return Result(subject: physics, alsoGood: algebraReady ? "algebra-1" : nil, reason: reason)
    }
}
