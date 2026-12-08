import Foundation

/// A printable practice sheet for the parent dashboard: questions with fresh numbers from the
/// lessons a child has finished (hardest topics first), an optional challenge puzzle, and an
/// answer key. Each "another sheet" gives new numbers.
public struct Worksheet: Sendable {
    public let courseTitle: String
    public let date: Date
    public let questions: [Curriculum.Question]
    /// A multi-step puzzle for the end, when one fits the topics met.
    public let challenge: (title: String, question: Curriculum.Question)?

    /// The answer as it would be written on the key: "12 laps", "B: 72 km/h", "True".
    public static func answer(_ q: Curriculum.Question) -> String {
        switch q.type {
        case .numeric: return [q.value.map { Expr.format($0) } ?? "?", q.unit ?? ""].filter { !$0.isEmpty }.joined(separator: " ")
        case .choice:
            guard let k = q.correct, let c = q.choices, k < c.count else { return "?" }
            return "\(letter(k)): \(c[k])"
        case .trueFalse: return q.truth == true ? "True" : "False"
        }
    }

    public static func letter(_ i: Int) -> String { String(UnicodeScalar(UInt8(65 + i))) }
}

extension ProgressEngine {
    /// A practice sheet for one course, or nil when no lesson in it is finished yet. `sheet` picks a
    /// different set of numbers (0 = the first sheet today).
    public func worksheet(_ p: PlayerProgress, subject: String, now: Date, count: Int = 10, sheet: Int = 0) -> Worksheet? {
        let done = curriculum.nodes(in: subject).filter { p.nodes[$0.id]?.completed == true }.compactMap(\.lesson)
        guard !done.isEmpty else { return nil }
        // predictions are answered by driving, so they don't belong on paper
        var byConcept: [String: [Curriculum.Question]] = [:]
        var order: [String] = []
        for l in done {
            let qs = l.check.filter { $0.measure == nil }
            guard !qs.isEmpty else { continue }
            if byConcept[l.concept] == nil { order.append(l.concept) }
            byConcept[l.concept, default: []] += qs
        }
        guard !order.isEmpty else { return nil }
        // hardest topics first; untried ones keep their path order
        order.sort { (p.concepts[$0]?.accuracy ?? 1) < (p.concepts[$1]?.accuracy ?? 1) }
        let seed = ("sheet\(sheet)" + dayKey(now) + subject).utf8.reduce(UInt64(0xcbf2_9ce4_8422_2325)) { ($0 ^ UInt64($1)) &* 0x100_0000_01b3 }
        var rng = SeededRNG(seed: seed)
        for c in order { byConcept[c]?.shuffle(using: &rng) }
        var out: [Curriculum.Question] = []
        var round = 0
        while out.count < count && round < 20 {
            for c in order where out.count < count {
                guard let qs = byConcept[c], round < qs.count * 3 else { continue }
                var v = qs[round % qs.count].variant(round: 1 + Int(rng.next() % 50), seed: seed &+ UInt64(out.count), level: numberLevel(p, concept: c))
                v.id = "\(qs[round % qs.count].id)~s\(out.count)"
                if !out.contains(where: { $0.prompt == v.prompt }) { out.append(v) }
            }
            round += 1
        }
        let puzzle = todaysPuzzle(p, subject: subject, now: now.addingTimeInterval(Double(sheet + 1) * 86400))
        let challenge = puzzle.flatMap { pz -> (String, Curriculum.Question)? in
            pz.concepts.allSatisfy { self.subject(ofConcept: $0) == subject } ? (pz.title, puzzleQuestion(pz, now: now.addingTimeInterval(Double(sheet + 7) * 86400), progress: p)) : nil
        }
        return Worksheet(courseTitle: curriculum.subject(subject)?.title ?? "", date: now, questions: out, challenge: challenge)
    }
}
