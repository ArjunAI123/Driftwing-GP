import SwiftUI
import ApexCore
import ApexLearn
import ApexUI

/// Formula Labs Education: STEM Racing — the App Store app.
@main
struct StemRacingApp: App {
    @State private var model = StemRacingApp.makeModel()
    @Environment(\.scenePhase) private var phase

    @MainActor static func makeModel() -> AppModel {
        let args = ProcessInfo.processInfo.arguments
        let uiTest = args.contains("-uitest")
        let bundled = try! CurriculumStore.bundled()
        // the Challenge test uses the playground's curriculum (demo lessons trimmed to two questions)
        let curriculum = uiTest && args.contains("-uitest-challenge") ? bundled.challengeEdition() : bundled
        let players: PlayerStorage
        if uiTest {
            // UI tests start fresh every run; "-uitest-seed-race" skips to the first race on the path.
            var p = PlayerProgress()
            if args.contains("-uitest-seed-race") || args.contains("-uitest-race") {
                p.onboarded = true
                for id in ["w1-speed", "w1-units", "w1-fractions"] { p.nodes[id] = .init(completed: true) }
            }
            // "-uitest-seed-timeup": today's 15-minute play limit is already used up
            if args.contains("-uitest-seed-timeup") {
                p.onboarded = true
                p.dailyLimitMinutes = 15
                p.minutesByDay[ProgressEngine(curriculum: curriculum).dayKey(Date())] = 20
            }
            // "-uitest-start <course>": a new player who has picked that course and done nothing yet
            if let i = args.firstIndex(of: "-uitest-start"), i + 1 < args.count {
                p.onboarded = true
                p.subjectID = args[i + 1]
            }
            // "-uitest-boss": Speed Street done up to its boss race
            if args.contains("-uitest-boss") {
                p.onboarded = true
                for id in ["w1-speed", "w1-units", "w1-fractions", "w1-race-meridian", "w1-acceleration", "w1-graphs", "w1-stopping"] { p.nodes[id] = .init(completed: true) }
            }
            // "-uitest-world-done": all of Speed Street finished (its certificate is in the dashboard)
            if args.contains("-uitest-world-done") {
                p.onboarded = true
                for id in ["w1-speed", "w1-units", "w1-fractions", "w1-race-meridian", "w1-acceleration", "w1-graphs", "w1-stopping", "w1-race-drag"] {
                    p.nodes[id] = .init(completed: true, completedAt: Date())
                }
            }
            // "-uitest-focus": answers that make units hard and speed strong (the dashboard's Worth practising card)
            if args.contains("-uitest-focus") {
                for (c, m, n, ok) in [("units", 1, 12, 7), ("fractions", 2, 8, 5), ("speed", 4, 10, 10)] {
                    var r = PlayerProgress.ConceptRecord()
                    r.mastery = m; r.answered = n; r.correct = ok
                    p.concepts[c] = r
                }
            }
            // "-uitest-mistakes": three missed Fundamentals questions waiting to be fixed
            if args.contains("-uitest-mistakes") { p.mistakes = ["w1-speed-1", "w1-speed-2", "w1-units-1"] }
            // a race opened for a screenshot or a check drives itself
            if args.contains("-uitest-race") { p.controls.steeringAssist = 1 }
            // "-uitest-players": Sam and Ravi share the device (Sam has just finished a lesson)
            var roster: PlayerRoster?
            let memory = MemoryProgressStore(p)
            if args.contains("-uitest-players") {
                var r = PlayerRoster()
                r.rename(PlayerRoster.firstID, to: "Sam")
                r.add(name: "Ravi")
                roster = r
                p.onboarded = true
                p.nodes["w1-speed"] = .init(completed: true, completedAt: Date())
                p.xp = 30
                memory.save(p)
            }
            players = MemoryPlayerStorage(first: memory, roster: roster)
        } else {
            players = FilePlayerStorage.applicationSupport()
        }
        let m = AppModel(curriculum: curriculum, players: players, entitlements: StoreEntitlements(), isUITest: uiTest)
        m.privacyPolicyURL = AppConfig.privacyPolicyURL
        // UI tests skip the cards' reading time unless they ask for one: "-uitest-read-seconds 6"
        if uiTest {
            let k = args.firstIndex(of: "-uitest-read-seconds")
            m.cardReadSeconds = k.flatMap { $0 + 1 < args.count ? Double(args[$0 + 1]) : nil } ?? 0
        }
        // "-uitest -uitest-race <course id>" opens that course's free race (screenshots, quick checks)
        if uiTest, let k = args.firstIndex(of: "-uitest-race"), k + 1 < args.count { m.open(.freeRace(args[k + 1])) }
        // "-uitest -uitest-sprint" opens Pit Stop Sprint (screenshots, quick checks)
        if uiTest, args.contains("-uitest-sprint") { m.open(.sprint) }
        // "-uitest -uitest-experiments" opens the Lab's experiment bench
        // (with "-uitest-challenge" too, the Challenge's Moon jump instead)
        if uiTest, args.contains("-uitest-experiments") {
            if args.contains("-uitest-challenge") { m.open(.challengeExperiment) } else { m.open(.lab); m.open(.experiments) }
        }
        // "-uitest -uitest-celebrate <world id>" or "c:<course id>" shows that celebration (screenshots, checks)
        if uiTest, let k = args.firstIndex(of: "-uitest-celebrate"), k + 1 < args.count {
            let v = args[k + 1]
            m.celebration = v.hasPrefix("c:") ? .course(String(v.dropFirst(2))) : .world(v)
        }
        return m
    }

    var body: some Scene {
        WindowGroup {
            // "-uitest -uitest-challenge" shows the Swift Student Challenge edition's guided path
            Group { if ProcessInfo.processInfo.arguments.contains("-uitest-challenge") { ChallengeRoot() } else { RootView() } }
                .environment(model)
                .task { await (model.entitlements as? StoreEntitlements)?.start() }
        }
        .onChange(of: phase) { _, p in if p != .active { model.notePlayTime() } }
    }
}

enum AppConfig {
    /// Must point at the published privacy policy before submission (see APPSTORE.md).
    static let privacyPolicyURL = URL(string: "https://example.com/formula-labs/privacy")
    /// The single non-consumable product.
    static let unlockProductID = "com.formulalabs.stemracing.unlock.allworlds"
}
