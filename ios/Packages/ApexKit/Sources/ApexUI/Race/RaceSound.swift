import Foundation
import AVFoundation
#if canImport(ApexCore)
import ApexCore
#endif

/// Synthesised race audio (no sound files): an engine tone whose pitch follows speed, and short
/// blips for gates, boosts, rings and splashes. Ported in spirit from the web game's WebAudio synth.
/// Uses the ambient category, so the silent switch and the player's own music are respected.
@MainActor
final class RaceSound {
    /// State shared with the audio thread. Plain values; an occasional torn read only colours one sample.
    final class Synth: @unchecked Sendable {
        var freq = 55.0, gain = 0.0, targetGain = 0.0
        var phase = 0.0, phase2 = 0.0
        var blips: [(f0: Double, f1: Double, t: Double, dur: Double, vol: Double, ph: Double)] = []
        let lock = NSLock()
        let rate: Double
        init(rate: Double) { self.rate = rate }

        func render(_ frames: Int, _ out: UnsafeMutablePointer<Float>) {
            lock.lock(); defer { lock.unlock() }
            let dt = 1 / rate
            for i in 0..<frames {
                gain += (targetGain - gain) * 0.0008
                phase += freq * dt; if phase > 1 { phase -= 1 }
                phase2 += freq * 1.5 * dt; if phase2 > 1 { phase2 -= 1 }
                // a soft saw plus a fifth: buzzy but not harsh
                var s = (phase * 2 - 1) * 0.55 + sin(phase2 * 2 * .pi) * 0.25
                s *= gain
                var k = 0
                while k < blips.count {
                    var b = blips[k]
                    let x = b.t / b.dur
                    let f = b.f0 + (b.f1 - b.f0) * x
                    b.ph += f * dt
                    s += sin(b.ph * 2 * .pi) * b.vol * (1 - x) * min(1, b.t * 200)
                    b.t += dt
                    if b.t >= b.dur { blips.remove(at: k) } else { blips[k] = b; k += 1 }
                }
                out[i] = Float(max(-1, min(1, s)))
            }
        }
    }

    private let engine = AVAudioEngine()
    private var synth: Synth?
    private(set) var running = false

    func start() {
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
        #endif
        let format = engine.outputNode.inputFormat(forBus: 0)
        let rate = format.sampleRate > 0 ? format.sampleRate : 44100
        let s = Synth(rate: rate)
        let mono = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1)!
        let node = AVAudioSourceNode(format: mono) { _, _, frameCount, buffers -> OSStatus in
            let abl = UnsafeMutableAudioBufferListPointer(buffers)
            if let p = abl.first?.mData?.assumingMemoryBound(to: Float.self) { s.render(Int(frameCount), p) }
            return noErr
        }
        engine.attach(node)
        engine.connect(node, to: engine.mainMixerNode, format: mono)
        engine.mainMixerNode.outputVolume = 0.35
        do { try engine.start(); synth = s; running = true } catch { running = false }
    }

    func stop() { engine.stop(); running = false }

    /// Engine pitch from speed; louder on the gas.
    func update(speed: Double, gas: Bool, boosting: Bool, racing: Bool) {
        guard let s = synth else { return }
        s.lock.lock()
        s.freq = 48 + min(130, speed) * 1.9 + (boosting ? 25 : 0)
        s.targetGain = racing ? (gas || boosting ? 0.32 : 0.18) : 0.08
        s.lock.unlock()
    }

    func setEngineGain(_ g: Double) {
        guard let s = synth else { return }
        s.lock.lock(); s.targetGain = g; s.gain = g; s.lock.unlock()
    }

    func blip(_ f0: Double, _ f1: Double, _ dur: Double, _ vol: Double = 0.25) {
        guard let s = synth else { return }
        s.lock.lock(); s.blips.append((f0, f1, 0, dur, vol, 0)); s.lock.unlock()
    }

    func play(_ e: CarEvent, tier: Int = 0) {
        switch e {
        case .checkpoint, .lap: blip(1320, 1760, 0.16)
        case .boost: blip(400, 1200, 0.3, 0.2)
        case .ring: blip(988, 1976, 0.18, 0.25)
        case .land: blip(160, 60, 0.15, 0.3)
        case .wall: blip(220, 90, 0.12, 0.25)
        case .respawn: blip(300, 600, 0.25, 0.2)
        case .checkpointMiss: blip(220, 160, 0.25, 0.2)
        case .lava: blip(180, 40, 0.6, 0.3)
        case .water: blip(900, 2600, 0.5, 0.18)
        default: break
        }
    }
}
