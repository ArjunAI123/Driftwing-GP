import Foundation
#if canImport(ApexCore)
import ApexCore
#endif
#if os(iOS)
import CoreMotion
import UIKit
#endif

/// Device tilt → steering. Wraps CoreMotion on iOS; does nothing elsewhere (Mac builds, tests).
@MainActor
final class MotionSource {
    private var tilt: TiltSteering
    var onSteer: ((Double) -> Void)?
    #if os(iOS)
    private let manager = CMMotionManager()
    #endif

    init(settings: ControlSettings) {
        tilt = TiltSteering(settings: settings, orientation: Self.currentOrientation())
    }

    var available: Bool { Self.isAvailable }

    /// Whether this device can steer by tilting (false in the Simulator, on a Mac and in tests).
    static var isAvailable: Bool {
        #if os(iOS) && !targetEnvironment(simulator)
        return CMMotionManager().isDeviceMotionAvailable
        #else
        return false
        #endif
    }

    /// Starts updates and calibrates the neutral position from the next few samples.
    func start() {
        tilt.recalibrate(orientation: Self.currentOrientation())
        #if os(iOS)
        guard manager.isDeviceMotionAvailable, !manager.isDeviceMotionActive else { return }
        manager.deviceMotionUpdateInterval = 1.0 / 60
        manager.startDeviceMotionUpdates(to: .main) { [weak self] motion, _ in
            guard let self, let g = motion?.gravity else { return }
            MainActor.assumeIsolated {
                let o = Self.currentOrientation()
                if o != self.tilt.orientation { self.tilt.recalibrate(orientation: o) }
                self.onSteer?(self.tilt.update(gx: g.x, gy: g.y, gz: g.z))
            }
        }
        #endif
    }

    func recalibrate() { tilt.recalibrate(orientation: Self.currentOrientation()) }

    func stop() {
        #if os(iOS)
        manager.stopDeviceMotionUpdates()
        #endif
    }

    static func currentOrientation() -> ScreenOrientation {
        #if os(iOS)
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        switch scene?.interfaceOrientation {
        case .landscapeLeft: return .landscapeLeft
        case .landscapeRight: return .landscapeRight
        case .portraitUpsideDown: return .portraitUpsideDown
        default: return .portrait
        }
        #else
        return .landscapeRight
        #endif
    }
}

/// Small haptic taps for gates, landings and boosts.
@MainActor
enum Haptics {
    static func tap(_ strong: Bool = false) {
        #if os(iOS)
        UIImpactFeedbackGenerator(style: strong ? .medium : .light).impactOccurred()
        #endif
    }
}
