import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

/// Boss races: the last race of every world. A pit stop of three questions on the world's lessons
/// comes first; each one right first time takes a second off the race time that counts for the
/// goal. The goal is the track's silver time, easing to bronze after two misses so no one gets stuck.
extension ProgressEngine {
    public static let pitStopQuestions = 3
    /// Seconds taken off for each pit-stop question right on the first try.
    public static let pitBonusPerAnswer = 1.0
    /// Misses before the boss goal eases from silver to bronze.
    public static let bossMissesBeforeEasier = 2

    /// True for the last race in its world.
    public func isBoss(_ nodeID: String) -> Bool {
        guard let w = curriculum.world(of: nodeID) else { return false }
        return w.units.flatMap(\.nodes).last { $0.kind == .race }?.id == nodeID
    }

    /// The time to beat (after the pit-stop bonus) for a boss race: silver, or bronze after two
    /// misses. One-lap tracks without medals (sprints) keep the race's own goal, if it has one.
    public func bossGoal(nodeID: String, medals: Medals?, misses: Int) -> Double? {
        guard let race = curriculum.node(nodeID)?.race else { return nil }
        guard race.laps == 1, let m = medals else { return race.goalTime }
        return misses >= Self.bossMissesBeforeEasier ? m.bronze : m.silver
    }

    /// Three questions from the world's lessons, with new numbers each attempt.
    public func pitStopQuestions(nodeID: String, seed: UInt64, progress p: PlayerProgress? = nil) -> [Curriculum.Question] {
        guard let w = curriculum.world(of: nodeID) else { return [] }
        var rng = SeededRNG(seed: seed)
        let lessons = w.units.flatMap(\.nodes).compactMap(\.lesson).shuffled(using: &rng)
        guard !lessons.isEmpty else { return [] }
        // one question per lesson, from different lessons where the world has enough of them
        return (0..<Self.pitStopQuestions).compactMap { i in
            let l = lessons[i % lessons.count]
            guard let q = l.check.filter({ $0.type != .trueFalse }).randomElement(using: &rng) ?? l.check.randomElement(using: &rng) else { return nil }
            var v = q.variant(round: 1 + Int(rng.next() % 40), seed: seed, level: p.map { numberLevel($0, concept: l.concept) } ?? .standard)
            v.id = "\(q.id)~p\(i)"
            return v
        }
    }

    public func bossMisses(_ p: PlayerProgress, nodeID: String) -> Int { p.bossMisses?[nodeID] ?? 0 }

    public func noteBossMiss(_ p: inout PlayerProgress, nodeID: String) {
        var m = p.bossMisses ?? [:]
        m[nodeID, default: 0] += 1
        p.bossMisses = m
    }
}
