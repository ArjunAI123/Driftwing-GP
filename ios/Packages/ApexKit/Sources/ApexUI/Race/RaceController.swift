import Foundation
import Observation
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The player's steering: the tilt value, or which side of the screen is held (touch fallback).
/// There are no pedals: the autopilot (races) or the activity (lessons) works gas and brake.
public struct ControlState: Sendable, Equatable {
    public var left = false, right = false
    /// −1…1 from tilt (used when the mode is tilt).
    public var tilt = 0.0
    /// A hardware keyboard (iPad, Mac): arrow keys or A/D held. Works in any steering mode.
    public var keyLeft = false, keyRight = false
    public init() {}
}

/// Drives one race or lesson activity at a fixed 120 Hz and publishes what the HUD shows.
@MainActor @Observable
public final class RaceController {
    /// Re-centres tilt steering on how the device is held right now (set by the race view).
    @ObservationIgnored var onRecenter: (() -> Void)?
    public enum Phase: Equatable { case countdown, racing, finished }

    public enum Mode {
        case activity(ActivityRun)
        case race(RaceRun, goalTime: Double?, medals: Medals?)
    }

    public let mode: Mode
    public private(set) var settings: ControlSettings
    public let ghost: Ghost?
    public private(set) var phase: Phase = .countdown
    public private(set) var countdown = 1.6
    // HUD, refreshed about 20 times a second
    public private(set) var speed = 0.0
    public private(set) var time = 0.0
    public private(set) var gateText = ""
    public private(set) var hint = ""
    public private(set) var toast: String?
    public private(set) var boosting = false
    /// Ahead (negative) or behind (positive) of the ghost at the last gate, shown for a few seconds.
    public private(set) var ghostGap: Double?
    private var gapT = 0.0
    /// How much of the race is done, 0…1 (for the HUD's progress bar).
    public private(set) var progress = 0.0
    public var controls = ControlState()
    public var units: SpeedUnit
    /// Car poses for the renderer: before and after the latest step, and how far between them we are.
    public private(set) var prev: Car
    public private(set) var cur: Car
    public private(set) var alpha = 0.0
    /// Events since the renderer last read them (sound, effects).
    public private(set) var pendingEvents: [CarEvent] = []

    private var acc = 0.0
    private var steerF = 0.0
    /// For the car model: whether the brakes are on (brake lights) and the steering the car got.
    private(set) var braking = false
    private(set) var steerShown = 0.0
    private var hudT = 0.0
    private var toastT = 0.0

    public init(mode: Mode, settings: ControlSettings, ghost: Ghost?, units: SpeedUnit) {
        var settings = settings
        // no motion sensor (Simulator, Mac): steer with the on-screen buttons instead
        if settings.mode == .tilt && !MotionSource.isAvailable { settings.mode = .touch }
        self.mode = mode; self.settings = settings; self.ghost = ghost; self.units = units
        let c: Car
        switch mode { case .activity(let a): c = a.car; case .race(let r, _, _): c = r.state }
        prev = c; cur = c
        refreshHUD()
    }

    public var run: RaceRun {
        switch mode { case .activity(let a): a.run; case .race(let r, _, _): r }
    }
    public var activity: ActivityRun? { if case .activity(let a) = mode { a } else { nil } }
    public var track: Track { run.track }

    /// Makes the way the device is held right now count as straight ahead. Called at "Go!" and
    /// when a paused race resumes, so the player never has to calibrate by hand.
    public func recenter() { onRecenter?() }

    /// Advances the simulation by real time `dt` (seconds). Call every frame.
    public func advance(_ dt: Double) {
        let dt = min(0.1, max(0, dt))
        if phase == .countdown {
            countdown -= dt
            if countdown <= 0 { phase = .racing; run.start(); recenter(); toastNow("Go!") }
        }
        acc += dt
        var n = 0
        while acc >= Sim.DT && n < 12 {
            prev = cur
            stepOnce()
            cur = run.state
            acc -= Sim.DT; n += 1
        }
        if acc > Sim.DT { acc = 0 }
        alpha = acc / Sim.DT
        hudT += dt
        if toastT > 0 { toastT -= dt; if toastT <= 0 { toast = nil } }
        if gapT > 0 { gapT -= dt; if gapT <= 0 { ghostGap = nil } }
        if hudT > 0.05 { hudT = 0; refreshHUD() }
    }

    /// The driver input from the controls, smoothed like the web game (about 0.2 s to full lock).
    func playerInput() -> CarInput {
        var inp = CarInput()
        let want: Double
        if controls.keyLeft || controls.keyRight { want = (controls.keyRight ? 1 : 0) - (controls.keyLeft ? 1 : 0) }
        else if settings.mode == .tilt { want = controls.tilt } else { want = (controls.right ? 1 : 0) - (controls.left ? 1 : 0) }
        let rise = settings.mode == .tilt ? 9.0 : 5.5, fall = 8.5
        let rate = (abs(want) > abs(steerF) && want * steerF >= 0) ? rise : fall
        steerF += max(-rate * Sim.DT, min(rate * Sim.DT, want - steerF))
        inp.steer = steerF
        return inp
    }

    private func stepOnce() {
        let inp = playerInput()
        switch mode {
        case .activity(let a):
            a.step(phase == .racing ? inp : .idle, settings: settings)
            steerShown = inp.steer
            if a.status != .running && phase != .finished { phase = .finished }
        case .race(let r, _, _):
            // the player steers (with any steering help); the autopilot works the pedals
            var use = Assist.blend(r.track, r.state, player: inp, strength: settings.steeringAssist)
            Autopilot.pedals(r.track, r.state, into: &use)
            r.step(phase == .racing ? use : .idle)
            braking = phase == .racing && use.brk > 0.05; steerShown = use.steer
            if r.finished && phase != .finished { phase = .finished }
        }
        let ev = run.events
        if !ev.isEmpty { pendingEvents += ev; handle(ev) }
    }

    private func handle(_ ev: [CarEvent]) {
        for e in ev {
            switch e {
            case .boost: toastNow("Boost!")
            case .glide: toastNow("Gliding! Tilt to steer")
            case .ring: toastNow("+50% speed")
            case .checkpointMiss: toastNow("Missed a gate")
            case .stall: toastNow("Stalled")
            case .lava: toastNow("Into the lava")
            case .water: toastNow("Splashdown")
            case .checkpoint, .lap:
                if let g = ghost?.gap(splits: run.state.splits) { ghostGap = g; gapT = 2.5; Announce.say(GhostGapText.spoken(g)) }
                if e == .lap, run.laps > 1, run.state.lap < run.laps { toastNow(run.state.lap == run.laps - 1 ? "Final lap" : "Lap \(run.state.lap + 1)") }
            default: break
            }
        }
    }

    private func toastNow(_ s: String) { toast = s; toastT = 1.3; Announce.say(s) }

    /// Hands the renderer the events since its last call.
    public func takeEvents() -> [CarEvent] { defer { pendingEvents.removeAll() }; return pendingEvents }

    public func respawn() { run.respawn(); prev = run.state; cur = run.state }

    private func refreshHUD() {
        let c = run.state
        speed = c.speed; time = c.time; boosting = c.boostT > 0 || c.ringT > 0
        let T = run.track
        if let end = T.sprintEnd { progress = min(1, Double(c.idx) / Double(max(1, end))) }
        else { progress = min(1, (Double(min(c.lap, run.laps)) + (c.lap < run.laps ? Double(c.idx) / Double(T.N) : 0)) / Double(max(1, run.laps))) }
        if let a = activity {
            hint = a.hudHint
            gateText = ""
        } else {
            let T = run.track
            gateText = T.isSprint ? "\(c.nextCp)/\(T.cps.count)" : "Gate \(c.nextCp)/\(T.cps.count) · Lap \(min(c.lap + 1, run.laps))/\(run.laps)"
            if case .race(_, let goal?, _) = mode { hint = "Goal: under \(String(format: "%.1f", goal)) s" } else { hint = "" }
        }
    }

    public var speedText: String {
        units.text(speed)
    }
}
