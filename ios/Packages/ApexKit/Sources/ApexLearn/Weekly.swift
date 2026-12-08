import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

// MARK: weekly challenge

/// One free track a week, picked from the date (so it works offline and is the same for everyone),
/// with the gold medal time as the target. Best times are kept per week.
extension ProgressEngine {
    /// "2026-W47": the week a date falls in.
    public func weekKey(_ d: Date) -> String {
        let c = calendar.dateComponents([.yearForWeekOfYear, .weekOfYear], from: d)
        return String(format: "%04d-W%02d", c.yearForWeekOfYear ?? 0, c.weekOfYear ?? 0)
    }

    /// This week's track: one of the free tracks every player has, in turn.
    public func weeklyTrack(_ now: Date) -> String {
        let pool = Courses.lessonCourses.sorted()
        let c = calendar.dateComponents([.yearForWeekOfYear, .weekOfYear], from: now)
        let n = (c.yearForWeekOfYear ?? 0) * 53 + (c.weekOfYear ?? 0)
        return pool[n % pool.count]
    }

    /// Your best time (ms) on this week's challenge, if you've raced it.
    public func weeklyBest(_ p: PlayerProgress, now: Date) -> Int? { p.weeklyBest?[weekKey(now)] }

    /// Records a weekly-challenge run. Returns true if it was a new best for the week.
    @discardableResult
    public func recordWeekly(_ p: inout PlayerProgress, time: Double, gold: Double?, now: Date) -> Bool {
        let ms = Int((time * 1000).rounded()), key = weekKey(now)
        var best = p.weeklyBest ?? [:]
        let isBest = best[key].map { ms < $0 } ?? true
        if isBest { best[key] = ms }
        // keep about a year of weeks
        if best.count > 60 { for k in best.keys.sorted().prefix(best.count - 60) { best[k] = nil } }
        p.weeklyBest = best
        if let g = gold, time <= g {
            var won = Set(p.weeklyGolds ?? [])
            won.insert(key)
            p.weeklyGolds = won.sorted()
        }
        return isBest
    }
}

// MARK: streak freezes

/// Streak freezes are earned, never bought: every third day the daily goal is reached earns one
/// (two at most). A freeze covers one missed day, so the streak carries on.
extension ProgressEngine {
    public static let maxFreezes = 2
    public static let goalDaysPerFreeze = 3

    public func freezes(_ p: PlayerProgress) -> Int { p.streakFreezes ?? 0 }

    /// Called when today's goal is reached. Returns true if that earned a freeze.
    func chargeFreeze(_ p: inout PlayerProgress) -> Bool {
        var charge = (p.freezeCharge ?? 0) + 1
        var earned = false
        if charge >= Self.goalDaysPerFreeze {
            charge = 0
            if freezes(p) < Self.maxFreezes { p.streakFreezes = freezes(p) + 1; earned = true }
        }
        p.freezeCharge = charge
        return earned
    }

    /// Whole days missed between the last active day and today (0 if active today or yesterday).
    func missedDays(_ p: PlayerProgress, now: Date) -> Int {
        guard let last = p.lastActiveDay, let lastDate = dateFromKey(last) else { return 0 }
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: lastDate), to: calendar.startOfDay(for: now)).day ?? 0
        return max(0, days - 1)
    }

    public func dateFromKey(_ k: String) -> Date? {
        let parts = k.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        return calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: 12))
    }
}
