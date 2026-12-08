import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

/// The parent dashboard's "This week": the last seven days (today included) in numbers, the topics
/// worked on, the strongest ones and the ones to practise, worked out from what the save already keeps.
public struct WeeklySummary: Sendable, Equatable {
    public var daysPlayed = 0
    public var minutes = 0.0
    public var xp = 0
    public var goalDays = 0
    public var lessons = 0
    public var races = 0
    /// Topics practised this week, by name.
    public var topics: [String] = []
    /// Practised this week with the best accuracy (at least 4 answers, 80% or more).
    public var strongest: [String] = []
    /// Practised topics under 70% correct, or with mistakes still to fix; the weakest first.
    public var toPractise: [String] = []
    public var mistakesOpen = 0

    /// One plain sentence for the top of the card (and for sharing).
    public var headline: String {
        guard daysPlayed > 0 else { return "No play in the last 7 days yet." }
        var parts = ["\(daysPlayed) \(daysPlayed == 1 ? "day" : "days") played", "\(Int(minutes.rounded())) minutes"]
        if lessons > 0 { parts.append("\(lessons) \(lessons == 1 ? "lesson" : "lessons")") }
        if races > 0 { parts.append("\(races) \(races == 1 ? "race" : "races")") }
        return "This week: " + parts.joined(separator: ", ") + "."
    }

    /// The whole summary as text a parent can share or save.
    public var shareText: String {
        var lines = ["Formula Labs Education: STEM Racing, the last 7 days", headline, "\(xp) XP earned; daily goal reached on \(goalDays) of 7 days."]
        if !topics.isEmpty { lines.append("Topics practised: " + topics.joined(separator: ", ") + ".") }
        if !strongest.isEmpty { lines.append("Strongest: " + strongest.joined(separator: ", ") + ".") }
        if !toPractise.isEmpty { lines.append("Worth practising: " + toPractise.joined(separator: ", ") + ".") }
        return lines.joined(separator: "\n")
    }
}

extension ProgressEngine {
    public func weeklySummary(_ p: PlayerProgress, now: Date) -> WeeklySummary {
        var s = WeeklySummary()
        let days = (0..<7).map { dayKey(calendar.date(byAdding: .day, value: -$0, to: now)!) }
        let start = calendar.date(byAdding: .day, value: -6, to: calendar.startOfDay(for: now))!
        let xpDays = p.xpByDay ?? [:]
        s.minutes = days.reduce(0) { $0 + (p.minutesByDay[$1] ?? 0) }
        s.xp = days.reduce(0) { $0 + (xpDays[$1] ?? 0) }
        s.daysPlayed = days.filter { (p.minutesByDay[$0] ?? 0) > 0 || (xpDays[$0] ?? 0) > 0 }.count
        s.goalDays = days.filter { (xpDays[$0] ?? 0) >= dailyGoal(p) }.count
        for n in curriculum.allNodes {
            guard let r = p.nodes[n.id], r.completed, let at = r.completedAt, at >= start, at <= now else { continue }
            if n.kind == .lesson { s.lessons += 1 } else { s.races += 1 }
        }
        let open = (p.mistakes ?? []).compactMap { concept(ofQuestion: $0) }
        s.mistakesOpen = open.count
        let week = curriculum.concepts.compactMap { c -> (Curriculum.Concept, PlayerProgress.ConceptRecord)? in
            guard let r = p.concepts[c.id], let last = r.lastPracticed, last >= start, last <= now else { return nil }
            return (c, r)
        }
        s.topics = week.map(\.0.name)
        s.strongest = week.filter { $0.1.answered >= 4 && $0.1.accuracy >= 0.8 && !open.contains($0.0.id) }
            .sorted { $0.1.accuracy > $1.1.accuracy }.prefix(3).map(\.0.name)
        s.toPractise = week.filter { ($0.1.answered >= 3 && $0.1.accuracy < 0.7) || open.contains($0.0.id) }
            .sorted { $0.1.accuracy < $1.1.accuracy }.prefix(3).map(\.0.name)
        return s
    }
}

/// One day on the parent dashboard's calendar.
public struct ActivityDay: Sendable, Equatable, Identifiable {
    public var id: String { day }
    public let day: String
    /// Day of the month, for the label.
    public let dayOfMonth: Int
    public let played: Bool
    public let goalMet: Bool
    /// After today (blank on the calendar).
    public let future: Bool
}

extension ProgressEngine {
    /// The last `weeks` whole weeks, Monday first, ending with the week that holds today.
    public func activityCalendar(_ p: PlayerProgress, now: Date, weeks: Int = 5) -> [ActivityDay] {
        let today = calendar.startOfDay(for: now)
        // back to this week's Monday (weekday: Sunday = 1 … Saturday = 7)
        let wd = calendar.component(.weekday, from: today)
        let monday = calendar.date(byAdding: .day, value: -((wd + 5) % 7), to: today)!
        let start = calendar.date(byAdding: .day, value: -7 * (weeks - 1), to: monday)!
        let xp = p.xpByDay ?? [:], goal = dailyGoal(p)
        return (0..<(7 * weeks)).map { k in
            let d = calendar.date(byAdding: .day, value: k, to: start)!
            let key = dayKey(d)
            return ActivityDay(day: key, dayOfMonth: calendar.component(.day, from: d),
                               played: (p.minutesByDay[key] ?? 0) > 0 || (xp[key] ?? 0) > 0,
                               goalMet: (xp[key] ?? 0) >= goal, future: d > today)
        }
    }
}

extension ProgressEngine {
    /// When the parent-set daily reminder should next fire: today at the set time if nothing's been
    /// played today and the time is still ahead, otherwise tomorrow at that time.
    public func nextReminder(_ p: PlayerProgress, minutes: Int, now: Date) -> Date {
        let today = calendar.date(byAdding: .minute, value: minutes, to: calendar.startOfDay(for: now))!
        if p.lastActiveDay != dayKey(now) && today > now { return today }
        return calendar.date(byAdding: .day, value: 1, to: today)!
    }
}
