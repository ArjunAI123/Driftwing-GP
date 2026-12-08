import Foundation
import Testing
@testable import ApexCore

/// Gravity in device coordinates, built from first principles (not from the code under test).
///
/// Start with the device in `o`, upright, screen facing the player, so gravity points straight down
/// the screen. Dip the right-hand edge `wheel` degrees (turn it clockwise like a wheel), then lean
/// the top back `lean` degrees about the screen's right axis (0 = upright, 90 = flat on its back). Screen axes: right, up, out of the screen.
/// UIKit's landscapeRight has the device's top edge pointing left (home indicator on the right).
func gravity(_ o: ScreenOrientation, wheel: Double, lean: Double = 35) -> (Double, Double, Double) {
    let w = wheel * .pi / 180, l = lean * .pi / 180
    // upright and level: g = (0, -1, 0) in screen axes. Turning clockwise by w: g = (sin w, -cos w, 0).
    // Leaning back by l rotates about the screen's right axis: the up part shrinks, the rest goes into the screen.
    let right = sin(w), up = -cos(w) * cos(l), z = -cos(w) * sin(l)
    // screen axes → CoreMotion device axes (x: right edge, y: top edge, z: out of the screen, in portrait)
    switch o {
    case .portrait: return (right, up, z)
    case .portraitUpsideDown: return (-right, -up, z)
    case .landscapeRight: return (up, -right, z)   // device x points up the screen, device y points left
    case .landscapeLeft: return (-up, right, z)    // device x points down the screen, device y points right
    }
}

@Suite("Tilt steering")
struct TiltTests {
    func settle(_ t: inout TiltSteering, _ o: ScreenOrientation, wheel: Double, lean: Double = 35, n: Int = 60) -> Double {
        var v = 0.0
        for _ in 0..<n { let g = gravity(o, wheel: wheel, lean: lean); v = t.update(gx: g.0, gy: g.1, gz: g.2) }
        return v
    }

    @Test("turning right steers right in every orientation, at any lean", arguments: [0.0, 35, 60, 80, 88])
    func signAndOrientation(_ lean: Double) throws {
        for o in ScreenOrientation.allCases {
            for w in [-30.0, -10, 10, 30] {
                let g = gravity(o, wheel: w, lean: lean)
                let a = try #require(TiltSteering.wheelAngle(gx: g.0, gy: g.1, gz: g.2, orientation: o))
                #expect((a > 0) == (w > 0), "\(o) lean \(lean): wheel \(w) gave \(a)")
                // the angle is the right edge's dip below horizontal: exactly the wheel angle, at any lean
                #expect(abs(a - w) < 1e-9, "\(o) lean \(lean): \(a) vs \(w)")
            }
        }
    }

    @Test("a real landscape-right sample: right edge (home side) dipped steers right")
    func physicalSample() throws {
        // Held in landscapeRight (home indicator on the right), leaned back 30°, the right-hand end
        // lowered. The right-hand end is the device's bottom, so gravity gains a −y component.
        let g = (-0.86, -0.25, -0.45)
        let a = try #require(TiltSteering.wheelAngle(gx: g.0, gy: g.1, gz: g.2, orientation: .landscapeRight))
        #expect(a > 10)
        let b = try #require(TiltSteering.wheelAngle(gx: g.0, gy: -g.1, gz: g.2, orientation: .landscapeRight))
        #expect(b < -10)
    }

    @Test("leaning forward or back never steers", arguments: ScreenOrientation.allCases)
    func pitchDoesNotSteer(_ o: ScreenOrientation) throws {
        var t = TiltSteering(settings: ControlSettings(), orientation: o)
        _ = settle(&t, o, wheel: 0, lean: 30)
        for lean in [5.0, 50, 75, 89] { #expect(settle(&t, o, wheel: 0, lean: lean) == 0, "lean \(lean)") }
    }

    @Test("steering still works with the device nearly flat")
    func nearlyFlat() {
        var t = TiltSteering(settings: ControlSettings(), orientation: .landscapeLeft)
        _ = settle(&t, .landscapeLeft, wheel: 0, lean: 85)
        #expect(settle(&t, .landscapeLeft, wheel: 15, lean: 85) > 0.3)
        #expect(settle(&t, .landscapeLeft, wheel: -15, lean: 85) < -0.3)
    }

    @Test("calibrates to the player's neutral grip", arguments: ScreenOrientation.allCases)
    func calibration(_ o: ScreenOrientation) {
        var t = TiltSteering(settings: ControlSettings(), orientation: o)
        // the player holds the device turned 8° and leaning 50°: that becomes straight ahead
        #expect(settle(&t, o, wheel: 8, lean: 50) == 0)
        #expect(abs(t.neutral! - 8) < 1e-9)
        let right = settle(&t, o, wheel: 8 + 20, lean: 50), left = settle(&t, o, wheel: 8 - 20, lean: 50)
        #expect(right > 0.3 && left < -0.3)
        #expect(abs(right + left) < 1e-6, "symmetric about neutral")
    }

    @Test("dead zone ignores small wobbles")
    func deadZone() {
        var s = ControlSettings(); s.deadZone = 4
        var t = TiltSteering(settings: s, orientation: .landscapeLeft)
        _ = settle(&t, .landscapeLeft, wheel: 0)
        #expect(settle(&t, .landscapeLeft, wheel: 3.5) == 0)
        #expect(settle(&t, .landscapeLeft, wheel: -3.5) == 0)
        #expect(settle(&t, .landscapeLeft, wheel: 6) > 0)
    }

    @Test("full lock at the sensitivity's angle, clamped beyond it")
    func fullLock() {
        for sens in [0.0, 0.5, 1.0] {
            var s = ControlSettings(); s.sensitivity = sens
            var t = TiltSteering(settings: s, orientation: .landscapeRight)
            _ = settle(&t, .landscapeRight, wheel: 0)
            #expect(abs(settle(&t, .landscapeRight, wheel: s.fullLockDegrees, n: 120) - 1) < 1e-6)
            #expect(abs(settle(&t, .landscapeRight, wheel: -80, n: 120) + 1) < 1e-6)
        }
    }

    @Test("higher sensitivity steers more for the same tilt")
    func sensitivity() {
        var out: [Double] = []
        for sens in [0.0, 0.5, 1.0] {
            var s = ControlSettings(); s.sensitivity = sens
            var t = TiltSteering(settings: s, orientation: .landscapeLeft)
            _ = settle(&t, .landscapeLeft, wheel: 0)
            out.append(settle(&t, .landscapeLeft, wheel: 10, n: 120))
        }
        #expect(out[0] < out[1] && out[1] < out[2])
    }

    @Test("laid flat it reads as level (not frozen); a bad sample holds the last steering")
    func flat() {
        var t = TiltSteering(settings: ControlSettings(), orientation: .landscapeLeft)
        _ = settle(&t, .landscapeLeft, wheel: 0, lean: 40)
        let v = settle(&t, .landscapeLeft, wheel: 15, lean: 40)
        #expect(v > 0.3)
        let bad = t.update(gx: 0.01, gy: 0.02, gz: -0.05)   // near-zero gravity: ignored
        #expect(abs(bad - v) < 0.05)
        var flat = 1.0
        for _ in 0..<30 { flat = t.update(gx: 0, gy: 0, gz: -1) }
        #expect(abs(flat) < 1e-3, "flat is straight ahead")
    }

    @Test("turning about the screen of a leaned-back device still steers the right way")
    func wheelAfterLean() throws {
        // lean back first, then rotate about the screen's normal: the right edge dips by
        // asin(sin w · cos lean), less than w but the same sign; the dead zone and calibration cope
        for o in ScreenOrientation.allCases {
            for lean in [20.0, 45, 70] {
                let w = 20.0 * .pi / 180, l = lean * .pi / 180
                let right = sin(w) * cos(l), up = -cos(w) * cos(l), z = -sin(l)
                let g: (Double, Double, Double)
                switch o {
                case .portrait: g = (right, up, z)
                case .portraitUpsideDown: g = (-right, -up, z)
                case .landscapeRight: g = (up, -right, z)
                case .landscapeLeft: g = (-up, right, z)
                }
                let a = try #require(TiltSteering.wheelAngle(gx: g.0, gy: g.1, gz: g.2, orientation: o))
                #expect(abs(a - asin(sin(w) * cos(l)) * 180 / .pi) < 1e-9 && a > 5, "\(o) lean \(lean): \(a)")
            }
        }
    }

    @Test("turning the device to the other landscape side keeps steering consistent after recalibrating")
    func flipMidRace() {
        var t = TiltSteering(settings: ControlSettings(), orientation: .landscapeLeft)
        _ = settle(&t, .landscapeLeft, wheel: 0)
        let a = settle(&t, .landscapeLeft, wheel: 15)
        t.recalibrate(orientation: .landscapeRight)
        _ = settle(&t, .landscapeRight, wheel: 0)
        let b = settle(&t, .landscapeRight, wheel: 15)
        #expect(abs(a - b) < 1e-6)
    }
}
