import Foundation

/// How the screen is turned, as UIKit's interface orientation (kept here so the logic is testable off-device).
public enum ScreenOrientation: String, Codable, Sendable, CaseIterable {
    case portrait, portraitUpsideDown
    /// Home indicator on the right: the device's top edge points left.
    case landscapeRight
    /// Home indicator on the left: the device's top edge points right.
    case landscapeLeft
}

/// Player control preferences (saved with progress).
public struct ControlSettings: Codable, Sendable, Equatable {
    public enum Mode: String, Codable, Sendable { case tilt, touch }
    public var mode: Mode = .tilt
    /// 0 = gentle (40° tilt for full lock) … 1 = twitchy (12°).
    public var sensitivity: Double = 0.5
    /// Tilt ignored around the neutral position, degrees.
    public var deadZone: Double = 3
    /// Steering help from the bot: 0 off, 0.5 helps, 1 steers for you.
    public var steeringAssist: Double = 0
    /// Unused: the autopilot always works the pedals. Kept so older saved settings still load.
    public var autoGas = false
    public init() {}

    /// Tilt angle that gives full lock, degrees.
    public var fullLockDegrees: Double { 40 - 28 * max(0, min(1, sensitivity)) }
}

/// Turns the device's gravity vector into a steering value, like turning a steering wheel.
/// Calibrated to the player's neutral grip at race start, with a dead zone and a response curve.
public struct TiltSteering: Sendable {
    public var settings: ControlSettings
    public private(set) var neutral: Double?
    public private(set) var orientation: ScreenOrientation
    private var smoothed = 0.0
    private var lastAngle = 0.0
    private var calibrationSamples: [Double] = []
    /// Low-pass weight per update at 60 Hz (higher = snappier).
    public var smoothing = 0.35

    public init(settings: ControlSettings, orientation: ScreenOrientation) {
        self.settings = settings; self.orientation = orientation
    }

    /// Steering angle in degrees (+ = right) from gravity in device coordinates (CoreMotion's `gravity`).
    ///
    /// It is how far the screen's right edge is tipped below horizontal (`asin` of gravity along the
    /// screen's right direction). Turning the device like a wheel and dipping one side both tip that
    /// edge, so this works whether the device is held upright, leaned back or nearly flat, and
    /// leaning it forward or back (pitch) never steers. Interface orientations map device axes to
    /// the screen: CoreMotion's x points to the right edge and y to the top edge in portrait.
    public static func wheelAngle(gx: Double, gy: Double, gz: Double, orientation: ScreenOrientation) -> Double? {
        let right: Double
        switch orientation {
        case .portrait: right = gx
        case .portraitUpsideDown: right = -gx
        case .landscapeRight: right = -gy   // device top edge points left: screen right is the device's bottom
        case .landscapeLeft: right = gy     // device top edge points right
        }
        let m = (gx * gx + gy * gy + gz * gz).squareRoot()
        guard m > 0.5 else { return nil }   // free fall or a bad sample
        return asin(max(-1, min(1, right / m))) * 180 / .pi
    }

    /// Starts a new calibration (call at race start, or when the orientation changes).
    public mutating func recalibrate(orientation: ScreenOrientation? = nil) {
        if let o = orientation { self.orientation = o }
        neutral = nil; calibrationSamples = []; smoothed = 0
    }

    /// Feed one motion sample; returns the steering value in −1 … 1.
    public mutating func update(gx: Double, gy: Double, gz: Double) -> Double {
        let angle = Self.wheelAngle(gx: gx, gy: gy, gz: gz, orientation: orientation) ?? lastAngle
        lastAngle = angle
        // neutral = average of the first 10 samples (about 1/6 s) after calibration starts
        if neutral == nil {
            calibrationSamples.append(angle)
            if calibrationSamples.count >= 10 { neutral = calibrationSamples.reduce(0, +) / Double(calibrationSamples.count) }
            return 0
        }
        var rel = angle - neutral!
        while rel > 180 { rel -= 360 }
        while rel < -180 { rel += 360 }
        let target = Self.response(rel, deadZone: settings.deadZone, fullLock: settings.fullLockDegrees)
        smoothed += (target - smoothed) * smoothing
        return smoothed
    }

    /// Dead zone, then a gentle curve (fine control near centre), clamped to full lock.
    public static func response(_ degrees: Double, deadZone: Double, fullLock: Double) -> Double {
        let a = abs(degrees)
        guard a > deadZone else { return 0 }
        let x = min(1, (a - deadZone) / max(1, fullLock - deadZone))
        return (degrees > 0 ? 1 : -1) * pow(x, 1.3)
    }
}
