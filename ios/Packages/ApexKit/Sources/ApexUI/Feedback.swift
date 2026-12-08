import Foundation
#if os(iOS)
import UIKit
#endif

/// Short synthesised sounds and haptics for the menus and lessons, so taps, right and wrong
/// answers and finishing a lesson all feel different. It reuses the race synth (no sound files),
/// so it follows the silent switch and mixes with the player's own music. Switched off in Settings.
@MainActor
enum Feedback {
    enum Cue { case tap, correct, wrong, solved, unlock, complete, newVersion }

    static var enabled = true
    private static var sound: RaceSound?

    static func play(_ cue: Cue) {
        haptic(cue)
        guard enabled, !isTesting else { return }
        if sound == nil { let s = RaceSound(); s.start(); s.update(speed: 0, gas: false, boosting: false, racing: false); s.silenceEngine(); sound = s }
        guard let s = sound else { return }
        switch cue {
        case .tap: s.blip(880, 990, 0.05, 0.12)
        case .correct: chord(s, [784, 988, 1319], gap: 0.07, dur: 0.18, vol: 0.18)
        case .solved: chord(s, [659, 784, 988], gap: 0.08, dur: 0.18, vol: 0.16)
        case .wrong: s.blip(330, 220, 0.22, 0.2)
        case .newVersion: s.blip(520, 780, 0.14, 0.14)
        case .unlock: chord(s, [523, 784], gap: 0.06, dur: 0.14, vol: 0.14)
        case .complete: chord(s, [523, 659, 784, 1047, 1319], gap: 0.09, dur: 0.24, vol: 0.18)
        }
    }

    private static func chord(_ s: RaceSound, _ notes: [Double], gap: Double, dur: Double, vol: Double) {
        for (k, f) in notes.enumerated() {
            DispatchQueue.main.asyncAfter(deadline: .now() + gap * Double(k)) { s.blip(f, f * 1.01, dur, vol) }
        }
    }

    private static func haptic(_ cue: Cue) {
        #if os(iOS)
        switch cue {
        case .tap, .newVersion: UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case .correct, .solved, .complete, .unlock: UINotificationFeedbackGenerator().notificationOccurred(.success)
        case .wrong: UINotificationFeedbackGenerator().notificationOccurred(.error)
        }
        #endif
    }

    /// UI tests run silent.
    private static let isTesting = ProcessInfo.processInfo.arguments.contains("-uitest")
}

extension RaceSound {
    /// Mutes the engine tone, leaving only blips (for menu sounds).
    func silenceEngine() { update(speed: 0, gas: false, boosting: false, racing: false); setEngineGain(0) }
}
