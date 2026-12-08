import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

/// The learning content, decoded from `curriculum.json`. Subjects (the courses a player picks, such
/// as Algebra 1) → worlds → units → nodes (lessons and races). In code they're "subjects" because
/// "course" already means a race track (`Courses`); on screen they're called courses.
public struct Curriculum: Codable, Sendable {
    public var version: Int
    public var subjects: [Subject]
    public var concepts: [Concept]
    public var worlds: [World]

    /// The original course: where players with older saves (and the playground) are.
    public static let defaultSubject = "physics-fundamentals"

    public struct Subject: Codable, Sendable, Identifiable, Hashable {
        public var id: String
        public var title: String
        /// Short line under the title ("Forces, energy and momentum").
        public var subtitle: String
        /// One or two sentences for the course picker.
        public var blurb: String
        /// SF Symbol name.
        public var icon: String
        /// Two hex colours for the card's gradient.
        public var color: String
        public var color2: String
        /// "Ages 8–11" etc.
        public var ages: String
        /// 1 = start here … 3 = hardest, drawn as dots.
        public var level: Int
    }

    public struct Concept: Codable, Sendable, Identifiable, Hashable {
        public var id: String
        public var name: String
        /// One sentence for the parent dashboard.
        public var summary: String
    }

    public struct World: Codable, Sendable, Identifiable {
        public var id: String
        /// The subject (course) this world belongs to.
        public var subject: String
        public var title: String
        public var subtitle: String
        /// Hex colour for the path map.
        public var color: String
        /// Free worlds are playable without the unlock purchase.
        public var free: Bool
        public var units: [Unit]
    }

    public struct Unit: Codable, Sendable, Identifiable {
        public var id: String
        public var title: String
        public var nodes: [Node]
    }

    public struct Node: Codable, Sendable, Identifiable {
        public enum Kind: String, Codable, Sendable { case lesson, race }
        public var id: String
        public var kind: Kind
        public var title: String
        /// Included in the Swift Student Challenge playground.
        public var demo: Bool?
        public var lesson: Lesson?
        public var race: Race?
    }

    public struct Lesson: Codable, Sendable {
        public var concept: String
        /// 1 = light, 2 = normal (default), 3 = key idea the rest of the course builds on.
        /// Key lessons get more reading time per card.
        public var importance: Int?
        public var cards: [Card]
        public var activity: ActivitySpec
        public var check: [Question]
    }

    public struct Card: Codable, Sendable, Hashable {
        /// Words a player aged 8–14 reads per second (about 130 words a minute, slower than adults).
        public static let wordsPerSecond = 2.2

        /// Every word on the card: title, paragraphs, formula, example, fact and label.
        public var wordCount: Int {
            let all = [title, formula ?? "", example ?? "", fact ?? "", label ?? ""] + body
            return all.reduce(0) { $0 + $1.split(whereSeparator: { $0 == " " || $0 == "\n" }).count }
        }

        /// How long the card stays up before Continue unlocks: reading time for its words, plus a
        /// few seconds to look at a formula or worked example, scaled by the lesson's importance
        /// (light ×0.75, normal ×1, key ×1.35), and kept between 20 and 60 seconds (every card
        /// stays up at least 20 s).
        public static let minReadingSeconds = 20.0
        public func readingSeconds(importance: Int = 2) -> Double {
            var s = Double(wordCount) / Self.wordsPerSecond
            if formula != nil { s += 4 }
            if example != nil { s += 3 }
            let scale = [0.75, 1.0, 1.35][min(max(importance, 1), 3) - 1]
            return min(60, max(Self.minReadingSeconds, (s * scale).rounded()))
        }

        public var title: String
        public var body: [String]
        public var formula: String?
        public var example: String?
        /// A "Planet Apex fact" linking the idea to the game.
        public var fact: String?
        /// Shown when the game's physics simplifies reality (arcade) or is changed for the lesson.
        public var label: String?
    }

    public struct Race: Codable, Sendable {
        public var track: String
        public var laps: Int
        public var briefing: String
        /// Finish under this time (seconds) to pass; otherwise any finish passes.
        public var goalTime: Double?
    }

    public struct Question: Codable, Sendable, Identifiable, Hashable {
        public enum Kind: String, Codable, Sendable { case choice, numeric, trueFalse }
        public var id: String
        public var type: Kind
        public var prompt: String
        public var choices: [String]?
        public var correct: Int?
        public var value: Double?
        public var tolerance: Double?
        public var unit: String?
        public var truth: Bool?
        /// Shown after answering, right or wrong.
        public var explain: String
        /// Shown after a wrong try: usually the formula to use. Falls back to the lesson's formulas.
        public var hint: String?
        /// Templates for the same question with new numbers, used after three misses.
        public var retries: [Retry]?
        /// Predictions only: which of the run's measurements to compare the guess with on the
        /// results screen (see `ActivityRun.measured`). With no `value`, the guess isn't marked
        /// right or wrong before the drive: the drive itself is the answer.
        public var measure: String?

        /// Grades an answer: a choice index, a typed number, or true/false.
        public func isCorrect(choice: Int? = nil, number: Double? = nil, bool: Bool? = nil) -> Bool {
            switch type {
            case .choice: return choice != nil && choice == correct
            case .numeric:
                guard let n = number, let v = value else { return false }
                return abs(n - v) <= (tolerance ?? 0) + 1e-9
            case .trueFalse: return bool != nil && bool == truth
            }
        }
    }

    // MARK: lookups

    public var allNodes: [Node] { worlds.flatMap { $0.units.flatMap(\.nodes) } }
    public var lessons: [Node] { allNodes.filter { $0.kind == .lesson } }
    public func node(_ id: String) -> Node? { allNodes.first { $0.id == id } }
    public func concept(_ id: String) -> Concept? { concepts.first { $0.id == id } }
    public func world(of nodeID: String) -> World? { worlds.first { $0.units.contains { $0.nodes.contains { $0.id == nodeID } } } }
    public func lessons(for concept: String) -> [Node] { lessons.filter { $0.lesson?.concept == concept } }
    public func subject(_ id: String) -> Subject? { subjects.first { $0.id == id } }
    public func worlds(in subject: String) -> [World] { worlds.filter { $0.subject == subject } }
    /// A subject's nodes in path order.
    public func nodes(in subject: String) -> [Node] { worlds(in: subject).flatMap { $0.units.flatMap(\.nodes) } }
    public func subject(of nodeID: String) -> Subject? { world(of: nodeID).flatMap { subject($0.subject) } }

    /// Only the nodes marked `demo` (the playground's trimmed path), keeping world and unit structure.
    /// The Swift Student Challenge edition: the whole curriculum, every world open, with the lesson
    /// the guided Challenge runs ("What is speed?") cut to its first question (working out the sprint's speed) so it fits in three minutes.
    public func challengeEdition(trimming lessonIDs: Set<String> = ["w1-speed"]) -> Curriculum {
        var c = self
        c.worlds = worlds.map { w in
            var w = w
            w.free = true
            w.units = w.units.map { u in
                var u = u
                u.nodes = u.nodes.map { n in
                    guard lessonIDs.contains(n.id), var l = n.lesson else { return n }
                    var n = n
                    l.check = Array(l.check.prefix(1)); n.lesson = l
                    return n
                }
                return u
            }
            return w
        }
        return c
    }

    public func demoOnly() -> Curriculum {
        var c = self
        c.worlds = worlds.compactMap { w in
            var w = w
            w.units = w.units.compactMap { u in
                var u = u
                // keep the demo within ~3 minutes: two check questions per lesson
                u.nodes = u.nodes.filter { $0.demo == true }.map { n in
                    var n = n
                    if var l = n.lesson { l.check = Array(l.check.prefix(2)); n.lesson = l }
                    return n
                }
                return u.nodes.isEmpty ? nil : u
            }
            w.free = true
            return w.units.isEmpty ? nil : w
        }
        c.subjects = subjects.filter { s in c.worlds.contains { $0.subject == s.id } }
        return c
    }
}

public enum CurriculumStore {
    public enum LoadError: Error { case missing }

    /// The bundled curriculum. The Swift package uses `Bundle.module`; the playground compiles
    /// everything as one app module (so `ApexCore` isn't a separate module there) and uses `Bundle.main`.
    public static func bundled() throws -> Curriculum {
        #if canImport(ApexCore)
        let bundle = Bundle.module
        #else
        let bundle = Bundle.main
        #endif
        guard let url = bundle.url(forResource: "curriculum", withExtension: "json") else { throw LoadError.missing }
        return try decode(Data(contentsOf: url))
    }

    public static func decode(_ data: Data) throws -> Curriculum { try JSONDecoder().decode(Curriculum.self, from: data) }
}
