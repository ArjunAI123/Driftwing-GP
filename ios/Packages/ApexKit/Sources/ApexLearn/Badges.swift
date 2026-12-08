import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

/// Badges for milestones: lessons finished, medals, streaks, worlds and courses. Every badge is
/// worked out from `PlayerProgress`, so older saves get the badges they've already earned.
public struct Badge: Identifiable, Sendable, Equatable {
    public enum Group: String, Sendable, CaseIterable { case learning = "Learning", racing = "Racing", habits = "Habits" }
    public let id: String
    public let title: String
    /// What to do to earn it, written for the player.
    public let goal: String
    /// SF Symbol name.
    public let icon: String
    public let group: Group
    /// How far along the player is (0…1), for the progress ring on locked badges.
    public let progress: Double
    public var earned: Bool { progress >= 1 }
}

extension ProgressEngine {
    /// Every badge, with the player's progress towards it, in display order.
    public func badges(_ p: PlayerProgress) -> [Badge] {
        let lessons = curriculum.lessons.filter { p.nodes[$0.id]?.completed == true }
        let lessonsDone = lessons.count
        let perfect = lessons.filter { (p.nodes[$0.id]?.bestScore ?? 0) >= 1 }.count
        let races = curriculum.allNodes.filter { $0.kind == .race && p.nodes[$0.id]?.completed == true }.count
        let medals = Array(p.medals.values)
        func count(_ k: Medals.Kind) -> Int { medals.filter { $0 == k }.count }
        let golds = count(.gold) + count(.author)
        let worldsDone = curriculum.worlds.filter { w in w.units.allSatisfy { $0.nodes.allSatisfy { p.nodes[$0.id]?.completed == true } } }.count
        let coursesDone = curriculum.subjects.filter { s in curriculum.nodes(in: s.id).allSatisfy { p.nodes[$0.id]?.completed == true } }.count
        let coursesTried = curriculum.subjects.filter { s in curriculum.nodes(in: s.id).contains { $0.kind == .lesson && p.nodes[$0.id]?.completed == true } }.count
        let mastered = p.concepts.values.filter { $0.mastery >= 5 }.count
        let streak = max(p.bestStreak, p.streak)

        func b(_ id: String, _ title: String, _ goal: String, _ icon: String, _ g: Badge.Group, _ have: Int, _ need: Int) -> Badge {
            Badge(id: id, title: title, goal: goal, icon: icon, group: g, progress: min(1, Double(have) / Double(max(1, need))))
        }
        return [
            b("first-lesson", "First lap", "Finish your first lesson.", "flag.fill", .learning, lessonsDone, 1),
            b("lessons-10", "Quick learner", "Finish 10 lessons.", "book.fill", .learning, lessonsDone, 10),
            b("lessons-25", "Bookworm", "Finish 25 lessons.", "books.vertical.fill", .learning, lessonsDone, 25),
            b("lessons-50", "Professor", "Finish 50 lessons.", "graduationcap.fill", .learning, lessonsDone, 50),
            b("perfect-5", "Sharp shooter", "Get every check question right in 5 lessons.", "checkmark.seal.fill", .learning, perfect, 5),
            b("mastered-3", "Expert", "Master 3 topics (fill their mastery bars).", "star.circle.fill", .learning, mastered, 3),
            b("fixer", "Fixer", "Fix 10 mistakes in a Fix your mistakes round.", "wrench.and.screwdriver.fill", .learning, p.mistakesFixed ?? 0, 10),
            b("puzzler", "Puzzler", "Solve 5 puzzles of the day.", "puzzlepiece.fill", .learning, p.puzzlesSolved ?? 0, 5),
            b("scientist", "Scientist", "Predict 5 Lab experiments within 10%.", "flask.fill", .learning, p.goodPredictions ?? 0, 5),
            b("sprint-15", "Quick thinker", "Score 15 in one Pit Stop Sprint.", "stopwatch.fill", .learning, p.sprintBest ?? 0, 15),
            b("world-1", "World explorer", "Finish every lesson and race in a world.", "globe.europe.africa.fill", .learning, worldsDone, 1),
            b("worlds-5", "Globetrotter", "Finish 5 worlds.", "airplane", .learning, worldsDone, 5),
            b("course-1", "Graduate", "Finish a whole course.", "rosette", .learning, coursesDone, 1),
            b("courses-2", "All-rounder", "Finish lessons in 2 different courses.", "square.grid.2x2.fill", .learning, coursesTried, 2),
            b("first-race", "Green light", "Finish a race on the path.", "flag.checkered", .racing, races, 1),
            b("races-10", "Road warrior", "Finish 10 races on the path.", "car.fill", .racing, races, 10),
            b("boss", "Boss beater", "Pass a boss race: the last race of a world.", "crown.fill", .racing,
              curriculum.allNodes.filter { $0.kind == .race && isBoss($0.id) && p.nodes[$0.id]?.completed == true }.count, 1),
            b("first-gold", "Gold rush", "Win a gold medal.", "medal.fill", .racing, golds, 1),
            b("golds-5", "Podium regular", "Win 5 gold medals.", "trophy.fill", .racing, golds, 5),
            b("author", "Beat the author", "Beat an author time.", "bolt.fill", .racing, count(.author), 1),
            b("weekly", "Weekly winner", "Beat the gold time in a weekly challenge.", "calendar.badge.checkmark", .racing, (p.weeklyGolds ?? []).count, 1),
            b("ticket", "Ticket to ride", "Use a race ticket on a locked track.", "ticket.fill", .racing, p.ticketsSpent ?? 0, 1),
            b("streak-3", "On a roll", "Play 3 days in a row.", "flame.fill", .habits, streak, 3),
            b("streak-7", "Week warrior", "Play 7 days in a row.", "flame.circle.fill", .habits, streak, 7),
            b("streak-30", "Unstoppable", "Play 30 days in a row.", "sparkles", .habits, streak, 30),
            b("goal-1", "Goal getter", "Reach your daily XP goal.", "target", .habits, goalDays(p), 1),
            b("goals-7", "Goal machine", "Reach your daily XP goal on 7 days.", "scope", .habits, goalDays(p), 7),
            b("warm-up", "Warmed up", "Finish a daily warm-up.", "sun.max.fill", .habits, p.warmUpDay == nil ? 0 : 1, 1),
            b("xp-500", "Rising star", "Earn 500 XP.", "bolt.circle.fill", .habits, p.xp, 500),
            b("xp-2000", "Superstar", "Earn 2,000 XP.", "star.fill", .habits, p.xp, 2000),
        ]
    }

    /// Badges earned but not yet shown to the player.
    public func newBadges(_ p: PlayerProgress) -> [Badge] {
        let seen = Set(p.badgesSeen ?? [])
        return badges(p).filter { $0.earned && !seen.contains($0.id) }
    }

    /// Marks every earned badge as shown.
    public func markBadgesSeen(_ p: inout PlayerProgress) {
        p.badgesSeen = badges(p).filter(\.earned).map(\.id)
    }
}
