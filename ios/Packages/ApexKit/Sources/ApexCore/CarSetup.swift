import Foundation

/// The Physics Lab's car setup: engine force and mass give acceleration through a = F ÷ m, and the
/// same brakes stop a heavier car more slowly. (Mass doesn't change how fast the car falls off a jump:
/// gravity pulls every mass at the same rate.)
public struct CarSetup: Sendable, Equatable {
    /// Engine driving force, newtons.
    public var engineN = 24_000.0
    /// Car and driver, kilograms.
    public var massKg = 800.0
    public init(engineN: Double = 24_000, massKg: Double = 800) { self.engineN = engineN; self.massKg = massKg }

    /// The brakes' force, newtons: 58 m/s² for the standard 800 kg car.
    public static let brakeN = 46_400.0
    public static let standard = CarSetup()

    /// a = F ÷ m, m/s².
    public var acceleration: Double { engineN / massKg }
    public var braking: Double { Self.brakeN / massKg }

    public func apply(to P: inout PhysicsParams) {
        let a = acceleration
        P.boostAcc *= a / P.acc
        P.acc = a
        P.brake = braking
    }
}
