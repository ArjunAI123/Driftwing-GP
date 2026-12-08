import Foundation

/// The few JavaScript math behaviours the physics depends on, reproduced exactly so the Swift
/// simulation rounds the same way as the web version (see the golden tests).
public enum JSMath {
    /// V8's `Math.hypot`: scale by the largest magnitude, then a Kahan-compensated sum of squares.
    @inline(__always) public static func hypot(_ a: Double, _ b: Double) -> Double {
        let x = abs(a), y = abs(b)
        let m = max(x, y)
        if m == .infinity { return .infinity }
        if a.isNaN || b.isNaN { return .nan }
        if m == 0 { return 0 }
        var sum = 0.0, comp = 0.0
        let n0 = x / m, s0 = n0 * n0 - comp, p0 = sum + s0
        comp = (p0 - sum) - s0; sum = p0
        let n1 = y / m, s1 = n1 * n1 - comp, p1 = sum + s1
        sum = p1
        return sum.squareRoot() * m
    }

    @inline(__always) public static func hypot(_ a: Double, _ b: Double, _ c: Double) -> Double {
        let x = abs(a), y = abs(b), z = abs(c)
        let m = max(x, y, z)
        if m == .infinity { return .infinity }
        if a.isNaN || b.isNaN || c.isNaN { return .nan }
        if m == 0 { return 0 }
        var sum = 0.0, comp = 0.0
        let n0 = x / m, s0 = n0 * n0 - comp, p0 = sum + s0
        comp = (p0 - sum) - s0; sum = p0
        let n1 = y / m, s1 = n1 * n1 - comp, p1 = sum + s1
        comp = (p1 - sum) - s1; sum = p1
        let n2 = z / m, s2 = n2 * n2 - comp, p2 = sum + s2
        sum = p2
        return sum.squareRoot() * m
    }

    /// `Math.round`: halves round up (towards +infinity).
    @inline(__always) public static func round(_ x: Double) -> Double { (x + 0.5).rounded(.down) }
    @inline(__always) public static func roundInt(_ x: Double) -> Int { Int((x + 0.5).rounded(.down)) }

    /// `Math.sign` (0 stays 0).
    @inline(__always) public static func sign(_ x: Double) -> Double { x > 0 ? 1 : x < 0 ? -1 : 0 }

    /// `Math.max(lo, Math.min(hi, x))`
    @inline(__always) public static func clamp(_ x: Double, _ lo: Double, _ hi: Double) -> Double { max(lo, min(hi, x)) }

    /// JS `a || b` for numbers: 0 and NaN fall back to `b`.
    @inline(__always) public static func or(_ a: Double, _ b: Double) -> Double { (a == 0 || a.isNaN) ? b : a }

    /// Positive modulo for ring-buffer indices.
    @inline(__always) public static func wrap(_ i: Int, _ n: Int) -> Int { ((i % n) + n) % n }
}
