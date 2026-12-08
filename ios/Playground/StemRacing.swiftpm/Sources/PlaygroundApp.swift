import SwiftUI

/// Formula Labs Education — Swift Student Challenge playground.
///
/// Opens in Challenge mode: a guided three-minute path through the app's best moments, one button
/// at a time. (1) The "What is speed?" lesson, with a Drag Strip sprint the game measures; (2) a
/// ledge-jump experiment on the Moon: predict, run, compare; (3) one question with "Watch it worked
/// out". The outro's "Explore everything" opens the full app with all four courses.
/// Everything is in memory, so every run starts fresh, and nothing touches the network.
@main
struct PlaygroundApp: App {
    @State private var model = PlaygroundApp.makeModel()

    @MainActor static func makeModel() -> AppModel {
        let full = try! CurriculumStore.bundled()
        // judges get about three minutes and no practice, so steering help starts switched on
        var start = PlayerProgress()
        start.controls.steeringAssist = 0.5
        return AppModel(curriculum: full.challengeEdition(), store: MemoryProgressStore(start), entitlements: AllUnlocked(),
                        ghostDirectory: nil, isPlayground: true)
    }

    var body: some Scene {
        WindowGroup {
            ChallengeRoot().environment(model)
        }
    }
}
