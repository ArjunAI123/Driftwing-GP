import Foundation

/// The parent dashboard's "Worth practising" card: the topics a child finds hardest, and the ones
/// they've got strong at, from their answers so far.
extension ProgressEngine {
    public struct FocusTopic: Identifiable, Sendable, Equatable {
        public var report: ConceptReport
        /// Missed questions in this topic still waiting in "Fix your mistakes".
        public var openMistakes: Int
        public var id: String { report.id }
        /// One line for a parent, e.g. "58% right over 12 answers · 2 mistakes to fix".
        public var detail: String {
            var parts = ["\(Int((report.accuracy * 100).rounded()))% right over \(report.answered) answers"]
            if openMistakes > 0 { parts.append(openMistakes == 1 ? "1 mistake to fix" : "\(openMistakes) mistakes to fix") }
            if report.dueForReview { parts.append("review due") }
            return parts.joined(separator: " · ")
        }
    }

    /// Answers needed before a topic is judged at all (a couple of slips on day one mean little).
    public static let focusMinAnswers = 4

    /// Up to `limit` topics to practise (under 75% right, or two or more mistakes still to fix),
    /// hardest first, and up to `limit` strongest topics (85% right or better), best first.
    public func focus(_ p: PlayerProgress, now: Date, limit: Int = 3) -> (practise: [FocusTopic], strongest: [FocusTopic]) {
        var conceptOf: [String: String] = [:]
        for l in curriculum.lessons { if let lesson = l.lesson { for q in lesson.check { conceptOf[q.id] = lesson.concept } } }
        var open: [String: Int] = [:]
        for m in p.mistakes ?? [] { if let c = conceptOf[m] { open[c, default: 0] += 1 } }
        let judged = report(p, now: now).filter { $0.answered >= Self.focusMinAnswers }
            .map { FocusTopic(report: $0, openMistakes: open[$0.id] ?? 0) }
        let practise = judged.filter { $0.report.accuracy < 0.75 || $0.openMistakes >= 2 }
            .sorted { ($0.report.accuracy, -$0.openMistakes, $0.report.name) < ($1.report.accuracy, -$1.openMistakes, $1.report.name) }
        let practiseIDs = Set(practise.map(\.id))
        let strongest = judged.filter { $0.report.accuracy >= 0.85 && !practiseIDs.contains($0.id) }
            .sorted { (-$0.report.mastery, -$0.report.accuracy, $0.report.name) < (-$1.report.mastery, -$1.report.accuracy, $1.report.name) }
        return (Array(practise.prefix(limit)), Array(strongest.prefix(limit)))
    }
}
