import Foundation
import SwiftUI
import Observation
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// Whether the paid worlds are unlocked. The App Store app supplies a StoreKit implementation;
/// the playground supplies `AllUnlocked`. ApexUI never imports StoreKit itself.
/// How a purchase attempt ended. `pending` is Ask to Buy: a parent has been asked to approve it on
/// their own device, and the unlock arrives later through `Transaction.updates`.
public enum PurchaseResult: Sendable, Equatable { case unlocked, pending, cancelled, failed }

@MainActor
public protocol Entitlements: AnyObject {
    var allWorldsUnlocked: Bool { get }
    /// Localised price, e.g. "$7.99" (nil while loading or when purchases are off).
    var priceText: String? { get }
    var purchasesAvailable: Bool { get }
    func purchase() async -> PurchaseResult
    func restore() async
}

@MainActor
public final class AllUnlocked: Entitlements {
    public init() {}
    public var allWorldsUnlocked: Bool { true }
    public var priceText: String? { nil }
    public var purchasesAvailable: Bool { false }
    public func purchase() async -> PurchaseResult { .unlocked }
    public func restore() async {}
}

/// Where progress lives: a JSON file (the app) or memory only (the playground, so judges start fresh).
public protocol ProgressStore: Sendable {
    func load() -> PlayerProgress?
    func save(_ p: PlayerProgress)
}

public struct FileProgressStore: ProgressStore {
    public let url: URL
    public init(url: URL) { self.url = url }
    public static func applicationSupport() -> FileProgressStore {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("ApexRush", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return FileProgressStore(url: dir.appendingPathComponent("progress.json"))
    }
    public func load() -> PlayerProgress? { (try? Data(contentsOf: url)).flatMap { try? JSONDecoder().decode(PlayerProgress.self, from: $0) } }
    public func save(_ p: PlayerProgress) { if let d = try? JSONEncoder().encode(p) { try? d.write(to: url, options: .atomic) } }
}

public final class MemoryProgressStore: ProgressStore, @unchecked Sendable {
    private var p: PlayerProgress?
    public init(_ p: PlayerProgress? = nil) { self.p = p }
    public func load() -> PlayerProgress? { p }
    public func save(_ p: PlayerProgress) { self.p = p }
}

/// Where each player's progress and ghost laps live, plus the list of players.
public protocol PlayerStorage: AnyObject {
    func loadRoster() -> PlayerRoster?
    func saveRoster(_ r: PlayerRoster)
    func progressStore(for id: String) -> ProgressStore
    func ghostDirectory(for id: String) -> URL?
    func deleteData(for id: String)
}

/// The app: Application Support/ApexRush. The first player keeps the files from before there were
/// players (progress.json, Ghosts/); the others get Players/<id>/.
public final class FilePlayerStorage: PlayerStorage {
    let base: URL
    public init(base: URL) { self.base = base; try? FileManager.default.createDirectory(at: base, withIntermediateDirectories: true) }
    public static func applicationSupport() -> FilePlayerStorage {
        FilePlayerStorage(base: FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("ApexRush", isDirectory: true))
    }
    private var rosterURL: URL { base.appendingPathComponent("players.json") }
    private func folder(_ id: String) -> URL {
        if id == PlayerRoster.firstID { return base }
        let d = base.appendingPathComponent("Players/\(id)", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    public func loadRoster() -> PlayerRoster? { (try? Data(contentsOf: rosterURL)).flatMap { try? JSONDecoder().decode(PlayerRoster.self, from: $0) } }
    public func saveRoster(_ r: PlayerRoster) { if let d = try? JSONEncoder().encode(r) { try? d.write(to: rosterURL, options: .atomic) } }
    public func progressStore(for id: String) -> ProgressStore { FileProgressStore(url: folder(id).appendingPathComponent("progress.json")) }
    public func ghostDirectory(for id: String) -> URL? { folder(id).appendingPathComponent("Ghosts", isDirectory: true) }
    public func deleteData(for id: String) {
        guard id != PlayerRoster.firstID else {
            try? FileManager.default.removeItem(at: base.appendingPathComponent("progress.json"))
            try? FileManager.default.removeItem(at: base.appendingPathComponent("Ghosts"))
            return
        }
        try? FileManager.default.removeItem(at: folder(id))
    }
}

/// UI tests and the playground: nothing is written to disk. The first player starts from `store`.
public final class MemoryPlayerStorage: PlayerStorage {
    private var roster: PlayerRoster?
    private var stores: [String: ProgressStore]
    private let ghosts: URL?
    public init(first store: ProgressStore, roster: PlayerRoster? = nil, ghostDirectory: URL? = nil) {
        self.stores = [PlayerRoster.firstID: store]; self.roster = roster; self.ghosts = ghostDirectory
    }
    public func loadRoster() -> PlayerRoster? { roster }
    public func saveRoster(_ r: PlayerRoster) { roster = r }
    public func progressStore(for id: String) -> ProgressStore {
        if let s = stores[id] { return s }
        let s = MemoryProgressStore(); stores[id] = s; return s
    }
    public func ghostDirectory(for id: String) -> URL? { id == PlayerRoster.firstID ? ghosts : nil }
    public func deleteData(for id: String) { stores[id] = MemoryProgressStore() }
}

/// Screens reachable from the path.
public enum Route: Hashable {
    case lesson(String)
    case race(String)
    case freeRace(String)
    /// This week's challenge track.
    case weekly(String)
    case review(String)
    case warmUp
    /// Today's puzzle.
    case puzzle
    case mistakes
    /// Pit Stop Sprint: 60 seconds of quick mental physics.
    case sprint
    case garage
    case courses
    case unlock
    case lab
    /// The Lab's experiment bench.
    case experiments
    /// The Challenge's experiment: a ledge jump on the Moon, then on to the next step.
    case challengeExperiment
    case formulaBook
    case badges
    case settings
    case parent
}

/// App-wide state: the curriculum, the player's progress and navigation.
/// The Swift Student Challenge path's own results: each experiment run and the final question.
public struct ChallengeLog: Equatable, Sendable {
    public struct Jump: Equatable, Sendable { public let gravity: Double; public let guess: Double; public let measured: Double }
    public var jumps: [Jump] = []
    /// Tries the last question took; nil until it's answered.
    public var questionTries: Int?
    public init() {}
}

@MainActor @Observable
public final class AppModel {
    public let curriculum: Curriculum
    public private(set) var engine: ProgressEngine
    public private(set) var progress: PlayerProgress
    public let entitlements: Entitlements
    public private(set) var ghosts: GhostStore?
    /// Everyone who plays on this device.
    public private(set) var roster: PlayerRoster
    /// "Who's playing?" is showing (at launch when there's more than one player, or from the map).
    public var choosingPlayer = false
    /// The playground: shorter onboarding, demo nodes only, a closing screen.
    public let isPlayground: Bool
    /// UI tests: everything drives itself (full steering assist; the autopilot always works the pedals).
    public let isUITest: Bool
    public var path: [Route] = []
    /// What happened in this Challenge run, for its closing screen (not saved).
    public var challengeLog = ChallengeLog()
    /// Replaces each lesson card's reading time (which comes from its length and the lesson's
    /// importance). The playground uses 0 so the Swift Student Challenge demo fits in 3 minutes;
    /// UI tests set it at launch. nil = use the card's own time.
    public var cardReadSeconds: Double?
    /// The published privacy policy (the app target sets it; the link sits behind the parental gate).
    public var privacyPolicyURL: URL?
    private var store: ProgressStore
    private let players: PlayerStorage
    private var sessionStart = Date()

    /// One player whose progress lives in `store` (the playground and older call sites).
    public convenience init(curriculum: Curriculum, store: ProgressStore, entitlements: Entitlements, ghostDirectory: URL?, isPlayground: Bool = false, isUITest: Bool = false) {
        self.init(curriculum: curriculum, players: MemoryPlayerStorage(first: store, ghostDirectory: ghostDirectory), entitlements: entitlements, isPlayground: isPlayground, isUITest: isUITest)
    }

    public init(curriculum: Curriculum, players: PlayerStorage, entitlements: Entitlements, isPlayground: Bool = false, isUITest: Bool = false) {
        self.curriculum = curriculum
        self.engine = ProgressEngine(curriculum: curriculum)
        self.players = players
        self.entitlements = entitlements
        self.isPlayground = isPlayground
        self.isUITest = isUITest
        self.cardReadSeconds = isPlayground ? 0 : nil
        let roster = players.loadRoster() ?? PlayerRoster()
        self.roster = roster
        let store = players.progressStore(for: roster.currentID)
        self.store = store
        self.ghosts = players.ghostDirectory(for: roster.currentID).map(GhostStore.init)
        var p = store.load() ?? PlayerProgress()
        if isUITest { p.controls.steeringAssist = 1; p.controls.mode = .touch }
        self.progress = p
        self.choosingPlayer = roster.players.count > 1
        Feedback.enabled = p.soundEffects ?? true
        refreshSharedFreeWorld()
        if !isPlayground && !isUITest { Reminders.reschedule(p, engine: engine) }
    }

    // MARK: players

    /// One line about a player for the parent dashboard.
    public struct PlayerSummary: Identifiable {
        public let player: Player
        public let xp: Int
        public let streak: Int
        public let steps: Int
        /// "today", "yesterday", "3 days ago", or nil when they haven't played yet.
        public let lastPlayed: String?
        /// Best Pit Stop Sprint score, or nil before a first round.
        public var sprintBest: Int? = nil
        public var id: String { player.id }
        public var line: String {
            var parts = ["\(xp) XP", streak == 1 ? "1-day streak" : "\(streak)-day streak", steps == 1 ? "1 step done" : "\(steps) steps done"]
            parts.append(lastPlayed.map { "played \($0)" } ?? "not started")
            return parts.joined(separator: " · ")
        }
    }

    public var playerSummaries: [PlayerSummary] {
        roster.players.map { pl in
            let p = pl.id == roster.currentID ? progress : (players.progressStore(for: pl.id).load() ?? PlayerProgress())
            var last: String?
            if let d = p.lastActiveDay, let day = engine.dateFromKey(d) {
                let n = engine.calendar.dateComponents([.day], from: engine.calendar.startOfDay(for: day), to: engine.calendar.startOfDay(for: now)).day ?? 0
                last = n <= 0 ? "today" : n == 1 ? "yesterday" : "\(n) days ago"
            }
            return PlayerSummary(player: pl, xp: p.xp, streak: engine.currentStreak(p, now: now), steps: p.nodes.values.filter(\.completed).count, lastPlayed: last, sprintBest: p.sprintBest)
        }
    }

    public var player: Player { roster.current }
    public var hasSeveralPlayers: Bool { roster.players.count > 1 }

    /// Switches to another player: their progress, ghosts and settings, back on their map.
    public func switchPlayer(_ id: String) {
        choosingPlayer = false
        guard id != roster.currentID, roster.players.contains(where: { $0.id == id }) else { return }
        notePlayTime()
        roster.select(id)
        players.saveRoster(roster)
        loadCurrentPlayer()
    }

    /// Adds a player (parent dashboard). They start at onboarding when chosen.
    @discardableResult
    public func addPlayer(name: String) -> Player? {
        let p = roster.add(name: name)
        if p != nil { players.saveRoster(roster) }
        return p
    }

    public func renamePlayer(_ id: String, to name: String) {
        roster.rename(id, to: name); players.saveRoster(roster)
    }

    public func setPlayerIcon(_ id: String, icon: String, color: String) {
        roster.setIcon(id, icon: icon, color: color); players.saveRoster(roster)
    }

    /// Removes a player and deletes their progress. The last player can't be removed.
    public func removePlayer(_ id: String) {
        let wasCurrent = id == roster.currentID
        guard roster.remove(id) else { return }
        players.deleteData(for: id)
        players.saveRoster(roster)
        if wasCurrent { loadCurrentPlayer() } else { refreshSharedFreeWorld() }
    }

    private func loadCurrentPlayer() {
        store = players.progressStore(for: roster.currentID)
        ghosts = players.ghostDirectory(for: roster.currentID).map(GhostStore.init)
        var p = store.load() ?? PlayerProgress()
        if isUITest { p.controls.steeringAssist = 1; p.controls.mode = .touch }
        progress = p
        path = []
        celebration = nil
        sessionStart = Date()
        Feedback.enabled = p.soundEffects ?? true
        refreshSharedFreeWorld()
        if !isPlayground && !isUITest { Reminders.reschedule(p, engine: engine) }
    }

    /// The free world is one per device: tell the engine what the other players chose.
    private func refreshSharedFreeWorld() {
        var chosen: [String] = []
        for o in roster.others {
            for c in engine.ownFreeCourses(players.progressStore(for: o.id).load() ?? PlayerProgress()) where !chosen.contains(c) { chosen.append(c) }
        }
        engine.otherPlayersFree = chosen
    }

    public var now: Date { Date() }
    /// Today's parent-set play limit is used up (never in the playground).
    public var timeUp: Bool { !isPlayground && engine.timeUp(progress, now: now) }
    public var car: CarBuild { CarBuild.byID(progress.carID) ?? .formula }
    public var entitled: Bool { entitlements.allWorldsUnlocked }
    /// The course the path shows (Physics Fundamentals until the player picks one).
    public var subjectID: String { engine.currentSubject(progress) }
    public var subject: Curriculum.Subject? { curriculum.subject(subjectID) }
    /// More than one course to choose from (the playground has just one).
    public var hasCourseChoice: Bool { curriculum.subjects.count > 1 }

    public func update(_ change: (inout PlayerProgress) -> Void) {
        let before = (progress.lastActiveDay, progress.reminderMinutes)
        change(&progress)
        store.save(progress)
        // the reminder skips a day already played, so move it when today first counts
        if !isPlayground && !isUITest && (before.0 != progress.lastActiveDay || before.1 != progress.reminderMinutes) {
            Reminders.reschedule(progress, engine: engine)
        }
    }

    /// Parent dashboard: a fresh start (settings kept). Back to the title screen.
    public func eraseEverything() {
        update { $0 = engine.eraseAll($0) }
        ghosts?.eraseAll()
        path = []
        refreshSharedFreeWorld()
    }

    public func state(of node: Curriculum.Node) -> ProgressEngine.NodeState {
        engine.state(of: node.id, in: progress, entitled: entitled)
    }

    public var hearts: Int { engine.hearts(progress, now: now) }
    public var streak: Int { engine.currentStreak(progress, now: now) }
    public var dueReviews: [String] { engine.dueReviews(progress, now: now) }

    /// Medals earned on any course (unlocks cars).
    /// Medal points: the best medal on each course, bronze 1, silver 2, gold 3, author 4.
    public var medalCount: Int {
        progress.medals.values.reduce(0) { n, m in n + (m == .author ? 4 : m == .gold ? 3 : m == .silver ? 2 : 1) }
    }
    /// Whether a world can be played (one free world in the whole game without the purchase).
    public func worldOpen(_ w: Curriculum.World) -> Bool { isPlayground || engine.worldOpen(w, progress, entitled: entitled) }
    /// The course whose first world is the player's free one, once they've finished a lesson there.
    public var freeCourse: Curriculum.Subject? { entitled ? nil : engine.freeCoursesChosen(progress).first.flatMap { curriculum.subject($0) } }
    /// What a course card says about its free world, for players without the purchase.
    public func freeNote(_ s: Curriculum.Subject) -> String? {
        guard !entitled, !isPlayground else { return nil }
        guard let chosen = freeCourse else { return "First world free" }
        return chosen.id == s.id ? "Your free world" : "Unlock to play"
    }
    /// The lesson courses are free; the rest of the course set comes with the unlock.
    public func courseUnlocked(_ id: String) -> Bool { entitled || Courses.lessonCourses.contains(id) || Courses.def(id)?.practice == true }
    public func carUnlocked(_ c: CarBuild) -> Bool { isPlayground || medalCount >= c.medalsToUnlock }

    /// Adds the time since the last call to today's play time (the parent dashboard shows it).
    public func notePlayTime() {
        let t = Date(), s = t.timeIntervalSince(sessionStart)
        sessionStart = t
        if s > 0 && s < 3600 { update { engine.addPlayTime(&$0, seconds: s, now: t) } }
    }

    /// A finished world or course, celebrated when the player is back on the map.
    public enum Celebration: Identifiable, Equatable {
        case world(String), course(String)
        public var id: String { switch self { case .world(let w): "w:" + w; case .course(let s): "c:" + s } }
    }
    public var celebration: Celebration?

    /// After a lesson or race is finished: if it completed its world (or the whole course), queue
    /// the celebration. `before` is the progress from just before the finish was recorded.
    public func checkMilestone(nodeID: String, before: PlayerProgress) {
        switch engine.milestone(nodeID: nodeID, before: before, after: progress) {
        case .world(let w): celebration = .world(w)
        case .course(let s): celebration = .course(s)
        case nil: break
        }
    }

    /// A short note after a purchase attempt, shown over the map or the unlock screen.
    public var storeMessage: String?
    public var buying = false

    /// Opens the App Store's payment sheet for the one unlock. Apple handles the grown-up part:
    /// Face ID or the Apple ID password, or an Ask to Buy request to a parent in Family Sharing.
    public func buyEverything() async {
        guard !buying else { return }
        buying = true
        defer { buying = false }
        switch await entitlements.purchase() {
        case .unlocked: storeMessage = "Everything is unlocked. Enjoy!"; Feedback.play(.complete)
        case .pending: storeMessage = "Request sent to a grown-up. Everything unlocks as soon as they approve it."
        case .cancelled: storeMessage = nil
        case .failed: storeMessage = "The App Store couldn't finish the purchase. Nothing was charged."
        }
    }

    public func open(_ r: Route) { path.append(r) }
    public func popToPath() { path.removeAll() }
}
