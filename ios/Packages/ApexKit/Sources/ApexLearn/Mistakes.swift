import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

/// Mistake replay: check questions a player got wrong on the first try are kept, and come back
/// with new numbers in a "Fix your mistakes" round until they're answered without a new version.
extension ProgressEngine {
    /// The most mistakes kept; the oldest drop off first.
    public static let maxMistakes = 40

    /// A question's id without the "~round" suffix its new-number versions carry.
    public static func baseID(_ id: String) -> String { id.split(separator: "~").first.map(String.init) ?? id }

    /// A check question by id (any version of it).
    public func question(_ id: String) -> Curriculum.Question? {
        let base = Self.baseID(id)
        for l in curriculum.lessons { if let q = l.lesson!.check.first(where: { $0.id == base }) { return q } }
        return nil
    }

    /// Remembers a question answered wrong on its first try.
    public func noteMistake(_ p: inout PlayerProgress, questionID: String) {
        let id = Self.baseID(questionID)
        guard question(id) != nil else { return }
        var m = p.mistakes ?? []
        m.removeAll { $0 == id }
        m.append(id)
        if m.count > Self.maxMistakes { m.removeFirst(m.count - Self.maxMistakes) }
        p.mistakes = m
    }

    /// Forgets a mistake once it's been fixed. Returns true if it was on the list.
    @discardableResult
    public func clearMistake(_ p: inout PlayerProgress, questionID: String) -> Bool {
        let id = Self.baseID(questionID)
        guard p.mistakes?.contains(id) == true else { return false }
        p.mistakes?.removeAll { $0 == id }
        p.mistakesFixed = (p.mistakesFixed ?? 0) + 1
        return true
    }

    /// Mistakes still to fix in a course, oldest first.
    public func mistakes(_ p: PlayerProgress, subject: String) -> [String] {
        let ids = Set(curriculum.nodes(in: subject).compactMap(\.lesson).flatMap(\.check).map(\.id))
        return (p.mistakes ?? []).filter { ids.contains($0) }
    }

    /// Up to `count` of the course's mistakes, oldest first, each with new numbers.
    public func mistakeQuestions(_ p: PlayerProgress, subject: String, now: Date, count: Int = 5) -> [Curriculum.Question] {
        let seed = UInt64(abs(Int(now.timeIntervalSince1970)))
        return mistakes(p, subject: subject).prefix(count).enumerated().compactMap { i, id in
            guard let q = question(id) else { return nil }
            var v = q.variant(round: 1 + i, seed: seed, level: numberLevel(p, question: q.id))
            v.id = "\(q.id)~m\(i)"
            return v
        }
    }

    /// A mistakes round finished: XP for each one fixed, and a streak day.
    @discardableResult
    public func completeMistakes(_ p: inout PlayerProgress, fixed: Int, now: Date) -> Reward {
        let xp = 5 + 4 * fixed
        let (goal, freeze) = awardXP(&p, xp: xp, now: now)
        return Reward(xp: xp, streakExtended: bumpStreak(&p, now: now), masteryUp: false, goalReached: goal, freezeEarned: freeze)
    }
}

// MARK: starting over (parent dashboard)

extension ProgressEngine {
    /// Clears one course's lessons, races, topics, mistakes and boss misses so it can be done again.
    /// XP, medals, best times and badges earned stay: they were earned.
    public func resetCourse(_ p: inout PlayerProgress, subject: String) {
        let nodes = curriculum.nodes(in: subject)
        for n in nodes { p.nodes[n.id] = nil; p.bossMisses?[n.id] = nil }
        let concepts = Set(nodes.compactMap(\.lesson?.concept))
        for c in concepts { p.concepts[c] = nil }
        let questions = Set(nodes.compactMap(\.lesson).flatMap(\.check).map(\.id))
        p.mistakes?.removeAll { questions.contains($0) }
    }

    /// A fresh start that keeps this device's settings (steering, sound, text size, daily goal).
    public func eraseAll(_ p: PlayerProgress) -> PlayerProgress {
        var fresh = PlayerProgress()
        fresh.controls = p.controls
        fresh.soundEffects = p.soundEffects
        fresh.largeText = p.largeText
        fresh.dailyGoal = p.dailyGoal
        return fresh
    }
}
