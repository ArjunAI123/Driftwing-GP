import Foundation
import AVFoundation
import SwiftUI

/// Reads lesson cards and questions aloud with the device's built-in voice (offline, nothing
/// downloaded). Maths symbols are spoken as words, so "v² ÷ r" becomes "v squared divided by r".
@MainActor
final class Narrator: NSObject, ObservableObject, AVSpeechSynthesizerDelegate {
    static let shared = Narrator()

    /// The text being read, if any (buttons show a stop icon while it plays).
    @Published private(set) var speaking: String?
    private let synth = AVSpeechSynthesizer()

    override init() {
        super.init()
        synth.delegate = self
        // a spoken card is something the player asked for, so it plays on its own audio session
        #if os(iOS)
        synth.usesApplicationAudioSession = false
        #endif
    }

    func toggle(_ text: String) {
        if speaking == text { stop(); return }
        stop()
        let u = AVSpeechUtterance(string: Self.spoken(text))
        u.rate = AVSpeechUtteranceDefaultSpeechRate * 0.92   // a touch slower for young listeners
        u.voice = AVSpeechSynthesisVoice(language: Locale.preferredLanguages.first?.hasPrefix("en") == true ? Locale.preferredLanguages.first : "en-GB")
        speaking = text
        synth.speak(u)
    }

    func stop() {
        if synth.isSpeaking { synth.stopSpeaking(at: .immediate) }
        speaking = nil
    }

    nonisolated func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) {
        Task { @MainActor in self.speaking = nil }
    }

    /// Turns written maths into words a speech voice reads properly.
    static func spoken(_ text: String) -> String {
        var t = text
        let swaps: [(String, String)] = [
            ("kg·m/s", " kilogram metres per second"), ("m/s²", " metres per second squared"), ("m/s", " metres per second"),
            ("km/h", " kilometres per hour"), ("²", " squared"), ("³", " cubed"), ("√", " the square root of "),
            ("÷", " divided by "), ("×", " times "), ("−", " minus "), ("≤", " is at most "), ("≥", " is at least "),
            ("≈", " is about "), ("→", ", so "), ("½", " a half "), ("¼", " a quarter "), ("°", " degrees"), ("π", " pi "),
            (" = ", " equals "), ("<", " is less than "), (">", " is more than "),
        ]
        for (a, b) in swaps { t = t.replacingOccurrences(of: a, with: b) }
        return t
    }
}

/// A small speaker button that reads the given text aloud (and stops it on a second tap).
struct ReadAloudButton: View {
    let text: String
    var id = "readAloud"
    @ObservedObject private var narrator = Narrator.shared

    var body: some View {
        let on = narrator.speaking == text
        Button { narrator.toggle(text) } label: {
            Image(systemName: on ? "stop.circle.fill" : "speaker.wave.2.circle.fill")
                .font(.system(size: 30)).symbolRenderingMode(.hierarchical)
                .foregroundStyle(.white)
                .contentTransition(.symbolEffect(.replace))
        }
        .buttonStyle(PressableStyle())
        .accessibilityLabel(on ? "Stop reading" : "Read aloud")
        .accessibilityIdentifier(id)
    }
}
