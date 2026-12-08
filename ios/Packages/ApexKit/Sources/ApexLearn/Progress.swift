import Foundation
#if canImport(ApexCore)
import ApexCore
#endif

/// Everything the player has done. One Codable value, saved locally; nothing leaves the device.
public struct PlayerProgress: Codable, Sendable, Equatable {
    public struct NodeRecord: Codable, Sendable, Equatable {
        public var completed = false
        public var attempts = 0
        /// Best check score, 0…1 (lessons) — or 1 for a finished race.
        public var bestScore = 0.0
        public var completedAt: Date?
        public var bonus = false
        public init(completed: Bool = false, completedAt: Date? = nil) { self.completed = completed; self.completedAt = completedAt }
    }

    public struct ConceptRecord: Codable, Sendable, Equatable {
        /// 0 = not started … 5 = mastered.
        public var mastery = 0
        public var answered = 0
        public var correct = 0
        /// Leitner box: decides the next review gap.
        public var box = 0
        public var lastPracticed: Date?
        public var nextReview: Date?
        public var accuracy: Double { answered == 0 ? 0 : Double(correct) / Double(answered) }
        public init(mastery: Int = 0, answered: Int = 0, correct: Int = 0) { self.mastery = mastery; self.answered = answered; self.correct = correct }
    }

    public var xp = 0
    public var streak = 0
    public var bestStreak = 0
    public var lastActiveDay: String?
    public var hearts = ProgressEngine.maxHearts
    public var heartsUpdatedAt: Date?
    public var nodes: [String: NodeRecord] = [:]
    public var concepts: [String: ConceptRecord] = [:]
    /// Best race times in milliseconds, by course.
    public var bestTimes: [String: Int] = [:]
    public var medals: [String: Medals.Kind] = [:]
    /// Minutes played, by day key (yyyy-MM-dd).
    public var minutesByDay: [String: Double] = [:]
    public var onboarded = false
    public var carID = CarBuild.formula.id
    public var carColor = "#ffcf1a"
    public var controls = ControlSettings()
    /// The course (curriculum subject) the path shows; nil until the player picks one.
    /// Optional so saves from before courses existed still load.
    public var subjectID: String?
    /// Menu and lesson sounds; nil (older saves) means on.
    public var soundEffects: Bool?
    /// The day (yyyy-MM-dd) the daily warm-up was last finished.
    public var warmUpDay: String?
    /// Race tickets used so far (each finished lesson earns one; see `ProgressEngine.raceTickets`).
    public var ticketsSpent: Int?
    /// Badges already shown to the player (see `ProgressEngine.badges`); nil in older saves.
    public var badgesSeen: [String]?
    /// XP earned on each day (day key → XP), for the daily goal.
    public var xpByDay: [String: Int]?
    /// The daily XP goal the player picked (nil means the default).
    public var dailyGoal: Int?
    /// Check questions answered wrong on the first try and not yet fixed (base ids, oldest first).
    public var mistakes: [String]?
    /// How many mistakes have been fixed in all.
    public var mistakesFixed: Int?
    /// Race against the ghost of your best run (nil means on).
    public var raceGhost: Bool?
    /// Boss races missed, by node id (the goal eases after a couple).
    public var bossMisses: [String: Int]?
    /// Settings: lessons and practice use larger text.
    public var largeText: Bool?
    /// Weekly challenge: best time (ms) by week ("2026-W47"), and the weeks a gold was won.
    public var weeklyBest: [String: Int]?
    public var weeklyGolds: [String]?
    /// Streak freezes saved, and goal days counted towards the next one.
    public var streakFreezes: Int?
    public var freezeCharge: Int?
    /// Days a freeze kept the streak going.
    public var freezesUsed: Int?
    /// The parent-set daily reminder: minutes after midnight, or nil for none.
    public var reminderMinutes: Int?
    /// The day today's puzzle was finished, and how many puzzles were solved without new numbers.
    public var puzzleDay: String?
    public var puzzlesSolved: Int?
    /// Lab experiments: runs, predictions within 10% (or a right yes/no), and today's XP allowance.
    public var experimentsRun: Int?
    public var goodPredictions: Int?
    public var experimentDay: String?
    public var experimentXPToday: Int?
    /// The parent-set daily play limit in minutes, or nil for none.
    public var dailyLimitMinutes: Int?
    /// Extra minutes a parent allowed today, by day key (only today's is kept).
    public var extraMinutes: [String: Int]?
    /// Pit Stop Sprint: best score, rounds played, and the day of the last round (XP once a day).
    public var sprintBest: Int?
    public var sprintRounds: Int?
    public var sprintDay: String?
    public init() {}
}

/// The rules of the learning path. Pure functions over `PlayerProgress`; the clock is passed in.
public struct ProgressEngine: Sendable {
    public static let maxHearts = 5
    public static let heartRefill: TimeInterval = 30 * 60
    /// Days until the next review for each Leitner box.
    public static let reviewDays = [1, 3, 7, 16, 35]

    public let curriculum: Curriculum
    public var calendar: Calendar
    /// Free worlds other players on this device have already chosen. The one free world belongs to
    /// the device, not to each player, so a second player can't open a second course for free.
    public var otherPlayersFree: [String] = []

    public init(curriculum: Curriculum, calendar: Calendar = .current) {
        self.curriculum = curriculum; self.calendar = calendar
    }

    public func dayKey(_ d: Date) -> String {
        let c = calendar.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
    }

    // MARK: unlocking

    public enum NodeState: Equatable, Sendable { case locked, needsPurchase, open, done }

    /// Nodes unlock in path order within their course: each needs the one before it finished, and
    /// every course's first node is open. Paid worlds also need the unlock.
    public func state(of nodeID: String, in p: PlayerProgress, entitled: Bool) -> NodeState {
        if p.nodes[nodeID]?.completed == true { return .done }
        let all = curriculum.world(of: nodeID).map { curriculum.nodes(in: $0.subject) } ?? []
        guard let i = all.firstIndex(where: { $0.id == nodeID }) else { return .locked }
        if let w = curriculum.world(of: nodeID), !worldOpen(w, p, entitled: entitled) { return .needsPurchase }
        if i == 0 { return .open }
        return p.nodes[all[i - 1].id]?.completed == true ? .open : .locked
    }

    // MARK: the free world

    /// Without the purchase, one world in the whole game is free: the free (first) world of whichever
    /// course the player finishes a lesson in first. Until then every course's first world is open
    /// to try. Saves from before this rule keep every free world they had already started.
    /// Returns the courses whose free world has been chosen (one, except in those older saves).
    public func freeCoursesChosen(_ p: PlayerProgress) -> [String] {
        let own = ownFreeCourses(p)
        return own.isEmpty ? otherPlayersFree : own
    }

    /// The free worlds this one player has chosen, ignoring the device's other players.
    public func ownFreeCourses(_ p: PlayerProgress) -> [String] {
        var out: [String] = []
        for w in curriculum.worlds where w.free && !out.contains(w.subject)
            && w.units.contains(where: { $0.nodes.contains { p.nodes[$0.id]?.completed == true } }) { out.append(w.subject) }
        return out
    }

    /// Whether a world can be played: everything with the purchase, otherwise only the free world.
    public func worldOpen(_ w: Curriculum.World, _ p: PlayerProgress, entitled: Bool) -> Bool {
        if entitled { return true }
        guard w.free else { return false }
        let chosen = freeCoursesChosen(p)
        return chosen.isEmpty || chosen.contains(w.subject)
    }

    /// The first node not yet done (where the path's "start" bubble sits).
    public func nextNode(_ p: PlayerProgress) -> Curriculum.Node? { nextNode(p, subject: currentSubject(p)) }
    public func nextNode(_ p: PlayerProgress, subject: String) -> Curriculum.Node? { curriculum.nodes(in: subject).first { p.nodes[$0.id]?.completed != true } }

    /// The course the player is on: their pick, or the first course.
    public func currentSubject(_ p: PlayerProgress) -> String {
        if let s = p.subjectID, curriculum.subject(s) != nil { return s }
        // saves from before courses existed were all Physics Fundamentals
        if curriculum.subject(Curriculum.defaultSubject) != nil { return Curriculum.defaultSubject }
        return curriculum.subjects.first?.id ?? ""
    }

    /// Finished and total lessons/races in a course, for the picker's progress ring.
    public func subjectProgress(_ p: PlayerProgress, subject: String) -> (done: Int, total: Int) {
        let n = curriculum.nodes(in: subject)
        return (n.filter { p.nodes[$0.id]?.completed == true }.count, n.count)
    }

    // MARK: hearts

    /// Hearts after refilling one per 30 minutes since the last change.
    public func hearts(_ p: PlayerProgress, now: Date) -> Int {
        guard p.hearts < Self.maxHearts, let t = p.heartsUpdatedAt else { return p.hearts }
        let gained = Int(now.timeIntervalSince(t) / Self.heartRefill)
        return min(Self.maxHearts, p.hearts + gained)
    }

    /// Seconds until the next heart refills, or nil when full.
    public func nextHeartIn(_ p: PlayerProgress, now: Date) -> TimeInterval? {
        let h = hearts(p, now: now)
        guard h < Self.maxHearts, let t = p.heartsUpdatedAt else { return nil }
        let elapsed = now.timeIntervalSince(t).truncatingRemainder(dividingBy: Self.heartRefill)
        return Self.heartRefill - elapsed
    }

    private func settleHearts(_ p: inout PlayerProgress, now: Date) {
        let h = hearts(p, now: now)
        if h != p.hearts, let t = p.heartsUpdatedAt {
            // keep the partial progress toward the next heart
            let used = Double(h - p.hearts) * Self.heartRefill
            p.heartsUpdatedAt = h >= Self.maxHearts ? nil : t.addingTimeInterval(used)
            p.hearts = h
        }
    }

    // MARK: answering

    /// Records one answer. A wrong answer in a lesson costs a heart; reviews never do.
    public func recordAnswer(_ p: inout PlayerProgress, concept: String, correct: Bool, review: Bool, now: Date) {
        settleHearts(&p, now: now)
        var c = p.concepts[concept] ?? .init()
        c.answered += 1; if correct { c.correct += 1 }
        c.lastPracticed = now
        p.concepts[concept] = c
        if !correct && !review && p.hearts > 0 {
            if p.hearts == Self.maxHearts { p.heartsUpdatedAt = now }
            p.hearts -= 1
        }
    }

    /// Whether a lesson can be started (or continued) right now.
    public func canPlayLesson(_ p: PlayerProgress, now: Date) -> Bool { hearts(p, now: now) > 0 }

    // MARK: completing

    public struct Reward: Equatable, Sendable {
        public var xp: Int; public var streakExtended: Bool; public var masteryUp: Bool
        /// True when this reward took today's XP past the daily goal.
        public var goalReached = false
        /// True when reaching the goal also earned a streak freeze.
        public var freezeEarned = false
        public init(xp: Int, streakExtended: Bool, masteryUp: Bool, goalReached: Bool = false, freezeEarned: Bool = false) {
            self.xp = xp; self.streakExtended = streakExtended; self.masteryUp = masteryUp; self.goalReached = goalReached; self.freezeEarned = freezeEarned
        }
    }

    /// A lesson finished: activity passed and the check answered. `score` is the fraction correct.
    @discardableResult
    public func completeLesson(_ p: inout PlayerProgress, nodeID: String, score: Double, bonus: Bool, now: Date) -> Reward {
        guard let node = curriculum.node(nodeID), let lesson = node.lesson else { return Reward(xp: 0, streakExtended: false, masteryUp: false) }
        var rec = p.nodes[nodeID] ?? .init()
        let first = !rec.completed
        rec.attempts += 1; rec.completed = true; rec.bestScore = max(rec.bestScore, score)
        rec.completedAt = rec.completedAt ?? now; rec.bonus = rec.bonus || bonus
        p.nodes[nodeID] = rec
        var xp = 10 + Int((score * 10).rounded()) + (score >= 1 ? 5 : 0) + (bonus ? 5 : 0)
        if !first { xp /= 2 }
        let (goal, freeze) = awardXP(&p, xp: xp, now: now)
        let up = schedule(&p, concept: lesson.concept, score: score, now: now, firstLearn: first)
        let ext = bumpStreak(&p, now: now)
        return Reward(xp: xp, streakExtended: ext, masteryUp: up, goalReached: goal, freezeEarned: freeze)
    }

    /// A race finished (passed means it met the goal time, if there was one).
    @discardableResult
    public func completeRace(_ p: inout PlayerProgress, nodeID: String?, track: String, time: Double, medal: Medals.Kind?, passed: Bool, now: Date) -> Reward {
        let ms = Int((time * 1000).rounded())
        if p.bestTimes[track].map({ ms < $0 }) ?? true { p.bestTimes[track] = ms }
        if let m = medal {
            let order: [Medals.Kind] = [.bronze, .silver, .gold, .author]
            if let old = p.medals[track], order.firstIndex(of: old)! >= order.firstIndex(of: m)! {} else { p.medals[track] = m }
        }
        var xp = 5
        switch medal { case .author: xp = 40; case .gold: xp = 30; case .silver: xp = 20; case .bronze: xp = 15; case nil: break }
        if let id = nodeID, passed {
            var rec = p.nodes[id] ?? .init()
            if !rec.completed { xp += 10 }
            rec.completed = true; rec.attempts += 1; rec.bestScore = 1; rec.completedAt = rec.completedAt ?? now
            p.nodes[id] = rec
        }
        let (goal, freeze) = awardXP(&p, xp: xp, now: now)
        return Reward(xp: xp, streakExtended: bumpStreak(&p, now: now), masteryUp: false, goalReached: goal, freezeEarned: freeze)
    }

    // MARK: daily goal

    /// The daily goals a player can pick, smallest first.
    public static let dailyGoals: [(xp: Int, name: String)] = [(20, "Relaxed"), (40, "Steady"), (80, "Keen"), (120, "Racer")]
    public static let defaultDailyGoal = 40

    public func dailyGoal(_ p: PlayerProgress) -> Int { p.dailyGoal ?? Self.defaultDailyGoal }
    public func xpToday(_ p: PlayerProgress, now: Date) -> Int { p.xpByDay?[dayKey(now)] ?? 0 }
    /// Days on which the goal of the time was met (counted against the goal the player has now).
    public func goalDays(_ p: PlayerProgress) -> Int { (p.xpByDay ?? [:]).values.filter { $0 >= dailyGoal(p) }.count }

    /// Adds XP to the total and to today. Says whether this crossed today's goal, and whether
    /// that earned a streak freeze.
    func awardXP(_ p: inout PlayerProgress, xp: Int, now: Date) -> (goal: Bool, freeze: Bool) {
        let before = xpToday(p, now: now), goal = dailyGoal(p)
        p.xp += xp
        var days = p.xpByDay ?? [:]
        days[dayKey(now), default: 0] += xp
        // keep about two months of days
        if days.count > 70, let cut = calendar.date(byAdding: .day, value: -60, to: now).map(dayKey) {
            days = days.filter { $0.key >= cut }
        }
        p.xpByDay = days
        let crossed = before < goal && before + xp >= goal
        return (crossed, crossed && chargeFreeze(&p))
    }

    // MARK: review

    /// Concepts due for review now, most overdue first.
    public func dueReviews(_ p: PlayerProgress, now: Date) -> [String] {
        p.concepts.filter { $0.value.nextReview.map { $0 <= now } ?? false }
            .sorted { $0.value.nextReview! < $1.value.nextReview! }.map(\.key)
    }

    /// Up to `count` questions about a concept, drawn from every lesson that teaches it (seeded, so stable per day).
    public func reviewQuestions(concept: String, count: Int = 5, seed: UInt64) -> [Curriculum.Question] {
        var pool = curriculum.lessons(for: concept).flatMap { $0.lesson!.check }
        var rng = SeededRNG(seed: seed)
        pool.shuffle(using: &rng)
        return Array(pool.prefix(count))
    }

    // MARK: milestones

    public enum Milestone: Equatable, Sendable { case world(String), course(String) }

    /// Whether finishing `nodeID` (progress went from `before` to `after`) completed its world, or
    /// its whole course.
    public func milestone(nodeID: String, before: PlayerProgress, after: PlayerProgress) -> Milestone? {
        guard let w = curriculum.world(of: nodeID) else { return nil }
        let nodes = w.units.flatMap(\.nodes)
        func done(_ p: PlayerProgress) -> Bool { nodes.allSatisfy { p.nodes[$0.id]?.completed == true } }
        guard !done(before), done(after) else { return nil }
        let courseDone = curriculum.nodes(in: w.subject).allSatisfy { after.nodes[$0.id]?.completed == true }
        return courseDone ? .course(w.subject) : .world(w.id)
    }

    // MARK: race tickets

    /// Each lesson finished (the first time) earns a ticket for one race on any track, even one
    /// that otherwise needs the unlock.
    public func raceTickets(_ p: PlayerProgress) -> Int {
        let earned = curriculum.lessons.filter { p.nodes[$0.id]?.completed == true }.count
        return max(0, earned - (p.ticketsSpent ?? 0))
    }

    @discardableResult
    public func spendTicket(_ p: inout PlayerProgress) -> Bool {
        guard raceTickets(p) > 0 else { return false }
        p.ticketsSpent = (p.ticketsSpent ?? 0) + 1
        return true
    }

    /// The course a concept is taught in.
    public func subject(ofConcept id: String) -> String? {
        lessons(forConcept: id).first.flatMap { curriculum.world(of: $0.id)?.subject }
    }
    private func lessons(forConcept id: String) -> [Curriculum.Node] { curriculum.lessons(for: id) }

    // MARK: daily warm-up

    /// The concept a check question teaches (for warm-up versions too: "w1-speed-1~3" → speed).
    public func concept(ofQuestion id: String) -> String? {
        let base = id.split(separator: "~").first.map(String.init) ?? id
        return curriculum.lessons.first { $0.lesson!.check.contains { $0.id == base } }?.lesson?.concept
    }

    /// Five quick questions for today: topics due for spaced review first, then the course's concepts
    /// the player finds hardest (lowest accuracy first, then the longest since practice), each with fresh numbers. Empty until a
    /// lesson in the course has been done.
    public func warmUpQuestions(_ p: PlayerProgress, subject: String, now: Date, count: Int = 5) -> [Curriculum.Question] {
        let lessons = curriculum.nodes(in: subject).compactMap(\.lesson)
        var concepts: [String] = []
        for l in lessons where p.concepts[l.concept] != nil && !concepts.contains(l.concept) { concepts.append(l.concept) }
        guard !concepts.isEmpty else { return [] }
        // topics due for spaced review come first (most overdue first), then the weakest
        concepts.sort {
            let a = p.concepts[$0]!, b = p.concepts[$1]!
            let da = a.nextReview.map { $0 <= now } ?? false, db = b.nextReview.map { $0 <= now } ?? false
            if da != db { return da }
            if da, a.nextReview != b.nextReview { return a.nextReview! < b.nextReview! }
            if a.accuracy != b.accuracy { return a.accuracy < b.accuracy }
            return (a.lastPracticed ?? .distantPast) < (b.lastPracticed ?? .distantPast)
        }
        let day = dayKey(now)
        // String.hashValue changes every launch; FNV-1a keeps the day's warm-up the same all day
        let seed = day.utf8.reduce(UInt64(0xcbf2_9ce4_8422_2325)) { ($0 ^ UInt64($1)) &* 0x100_0000_01b3 }
        var rng = SeededRNG(seed: seed)
        var out: [Curriculum.Question] = []
        var k = 0
        // round-robin over the weakest concepts (at most three), one question at a time
        let pool = Array(concepts.prefix(3))
        while out.count < count && k < count * 4 {
            let c = pool[k % pool.count]
            let qs = lessons.filter { $0.concept == c }.flatMap(\.check).shuffled(using: &rng)
            if let q = qs.first(where: { q in !out.contains { $0.id.hasPrefix(q.id) } }) ?? qs.first {
                // new numbers every day
                var v = q.variant(round: 1 + Int(rng.next() % 50), seed: seed, level: numberLevel(p, concept: c))
                v.id = "\(q.id)~w\(out.count)"
                out.append(v)
            }
            k += 1
        }
        return out
    }

    /// How friendly new numbers should be on a topic: easier while it's going badly (under 60% right,
    /// or mastery 0–1 after a few answers), harder once it's strong (85%+ right and mastery 3+),
    /// standard otherwise and until there are four answers to go on.
    public func numberLevel(_ p: PlayerProgress, concept: String?) -> NumberLevel {
        guard let c = concept, let r = p.concepts[c], r.answered >= 4 else { return .standard }
        if r.accuracy < 0.6 || r.mastery <= 1 { return .easier }
        if r.accuracy >= 0.85 && r.mastery >= 3 { return .harder }
        return .standard
    }

    /// The level for a question (by its lesson's topic).
    public func numberLevel(_ p: PlayerProgress, question id: String) -> NumberLevel {
        numberLevel(p, concept: concept(ofQuestion: Self.baseID(id)))
    }

    public func warmUpDone(_ p: PlayerProgress, now: Date) -> Bool { p.warmUpDay == dayKey(now) }

    /// The warm-up finished: XP for each right answer and a streak day.
    @discardableResult
    public func completeWarmUp(_ p: inout PlayerProgress, correct: Int, now: Date) -> Reward {
        p.warmUpDay = dayKey(now)
        let xp = 5 + 3 * correct
        let (goal, freeze) = awardXP(&p, xp: xp, now: now)
        return Reward(xp: xp, streakExtended: bumpStreak(&p, now: now), masteryUp: false, goalReached: goal, freezeEarned: freeze)
    }

    /// A review finished. A good review raises mastery and refills all hearts.
    @discardableResult
    public func completeReview(_ p: inout PlayerProgress, concept: String, score: Double, now: Date) -> Reward {
        let up = schedule(&p, concept: concept, score: score, now: now, firstLearn: false)
        p.hearts = Self.maxHearts; p.heartsUpdatedAt = nil
        let xp = 5 + Int((score * 5).rounded())
        let (goal, freeze) = awardXP(&p, xp: xp, now: now)
        return Reward(xp: xp, streakExtended: bumpStreak(&p, now: now), masteryUp: up, goalReached: goal, freezeEarned: freeze)
    }

    /// Leitner scheduling: ≥ 80% moves the concept up a box (longer gap) and mastery up a level;
    /// below 60% moves it down a box so it comes back sooner.
    private func schedule(_ p: inout PlayerProgress, concept: String, score: Double, now: Date, firstLearn: Bool) -> Bool {
        var c = p.concepts[concept] ?? .init()
        var up = false
        if firstLearn {
            if c.mastery < 1 { c.mastery = 1; up = true }
            c.box = score >= 0.8 ? 1 : 0
        } else if score >= 0.8 {
            c.box = min(Self.reviewDays.count - 1, c.box + 1)
            if c.mastery < 5 { c.mastery += 1; up = true }
        } else if score < 0.6 {
            c.box = max(0, c.box - 1)
        }
        c.lastPracticed = now
        c.nextReview = calendar.date(byAdding: .day, value: Self.reviewDays[c.box], to: calendar.startOfDay(for: now))
        p.concepts[concept] = c
        return up
    }

    // MARK: streak and time

    /// Counts today toward the streak. Returns true if the streak grew.
    @discardableResult
    public func bumpStreak(_ p: inout PlayerProgress, now: Date) -> Bool {
        let today = dayKey(now)
        if p.lastActiveDay == today { return false }
        let yesterday = dayKey(calendar.date(byAdding: .day, value: -1, to: now)!)
        let missed = missedDays(p, now: now)
        if p.lastActiveDay == yesterday {
            p.streak += 1
        } else if missed > 0 && missed <= freezes(p) && p.streak > 0 {
            // saved freezes cover the missed days
            p.streakFreezes = freezes(p) - missed
            p.freezesUsed = (p.freezesUsed ?? 0) + missed
            p.streak += 1
        } else {
            p.streak = 1
        }
        p.bestStreak = max(p.bestStreak, p.streak)
        p.lastActiveDay = today
        return true
    }

    /// The streak as it stands today (0 if a day was missed).
    public func currentStreak(_ p: PlayerProgress, now: Date) -> Int {
        guard let last = p.lastActiveDay else { return 0 }
        let yesterday = dayKey(calendar.date(byAdding: .day, value: -1, to: now)!)
        if last == dayKey(now) || last == yesterday { return p.streak }
        // still alive if saved freezes cover the days missed so far
        return missedDays(p, now: now) <= freezes(p) ? p.streak : 0
    }

    public func addPlayTime(_ p: inout PlayerProgress, seconds: Double, now: Date) {
        p.minutesByDay[dayKey(now), default: 0] += seconds / 60
    }

    // MARK: daily play limit

    /// The limits a parent can pick, in minutes.
    public static let dailyLimits = [15, 30, 45, 60, 90, 120]
    public static let extraTimeStep = 15

    /// Minutes allowed today (the limit plus any extra time), or nil with no limit.
    public func minutesAllowed(_ p: PlayerProgress, now: Date) -> Int? {
        p.dailyLimitMinutes.map { $0 + (p.extraMinutes?[dayKey(now)] ?? 0) }
    }

    /// Minutes of play left today, or nil with no limit.
    public func minutesLeft(_ p: PlayerProgress, now: Date) -> Double? {
        minutesAllowed(p, now: now).map { max(0, Double($0) - (p.minutesByDay[dayKey(now)] ?? 0)) }
    }

    /// Today's limit is used up. Checked between activities, never in the middle of one.
    public func timeUp(_ p: PlayerProgress, now: Date) -> Bool { (minutesLeft(p, now: now) ?? 1) <= 0 }

    /// A parent allows some extra minutes today.
    public func grantExtraTime(_ p: inout PlayerProgress, minutes: Int = extraTimeStep, now: Date) {
        let day = dayKey(now)
        p.extraMinutes = [day: (p.extraMinutes?[day] ?? 0) + minutes]
    }

    // MARK: parent dashboard

    public struct ConceptReport: Identifiable, Sendable, Equatable {
        public var id: String
        public var name: String
        public var summary: String
        public var mastery: Int
        public var accuracy: Double
        public var answered: Int
        public var lastPracticed: Date?
        public var dueForReview: Bool
        public var lessonsDone: Int
        public var lessonsTotal: Int
    }

    public func report(_ p: PlayerProgress, now: Date) -> [ConceptReport] {
        curriculum.concepts.map { c in
            let r = p.concepts[c.id] ?? .init(), ls = curriculum.lessons(for: c.id)
            return ConceptReport(id: c.id, name: c.name, summary: c.summary, mastery: r.mastery, accuracy: r.accuracy, answered: r.answered,
                                 lastPracticed: r.lastPracticed, dueForReview: r.nextReview.map { $0 <= now } ?? false,
                                 lessonsDone: ls.filter { p.nodes[$0.id]?.completed == true }.count, lessonsTotal: ls.count)
        }
    }

    /// Minutes played on each of the last `days` days, oldest first.
    public func minutes(_ p: PlayerProgress, lastDays days: Int, now: Date) -> [(day: String, minutes: Double)] {
        (0..<days).reversed().map { k in
            let d = dayKey(calendar.date(byAdding: .day, value: -k, to: now)!)
            return (d, p.minutesByDay[d] ?? 0)
        }
    }
}

/// SplitMix64: a small deterministic RNG so review sets are reproducible.
public struct SeededRNG: RandomNumberGenerator, Sendable {
    private var s: UInt64
    public init(seed: UInt64) { s = seed &+ 0x9E3779B97F4A7C15 }
    public mutating func next() -> UInt64 {
        s &+= 0x9E3779B97F4A7C15
        var z = s
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}
