import Foundation

/// The car builds ported from the web garage. Physics is shared; each car spends 24 rating points.
public struct CarBuild: Identifiable, Sendable, Equatable {
    public enum Body: String, Sendable { case formula, wedge, mouse, duck, cheese, hotdog, vortex, toaster, chicken }
    public let id: String
    public let name: String
    public let tag: String
    public let ratings: CarRatings
    public let body: Body
    /// What this car is best at, in one line a 9-year-old can use to choose.
    public let specialty: String
    /// How many medal points unlock it (best medal on each course: bronze 1, silver 2, gold 3, author 4).
    /// Every car can be earned on the three free courses (12 points at most).
    public let medalsToUnlock: Int

    public var stats: StatMultipliers { ratings.multipliers }

    public static let formula = CarBuild(id: "formula", name: "Formula", tag: "Open-wheel single seater", ratings: .init(spd: 6, acc: 6, hnd: 6, drf: 6),
                                         body: .formula, specialty: "Balanced: the one to learn on", medalsToUnlock: 0)
    public static let wedge = CarBuild(id: "wedge", name: "Wedge GT", tag: "Low, angular supercar", ratings: .init(spd: 8, acc: 5, hnd: 6, drf: 5),
                                       body: .wedge, specialty: "Steady in corners, slow off the line", medalsToUnlock: 1)
    public static let mouse = CarBuild(id: "mouse", name: "Mouse Racer", tag: "Formula car, rodent driver", ratings: .init(spd: 5, acc: 8, hnd: 6, drf: 5),
                                       body: .mouse, specialty: "Quickest off the line", medalsToUnlock: 2)
    public static let cheese = CarBuild(id: "cheese", name: "Cheese Wheeler", tag: "A wedge of Swiss on wheels", ratings: .init(spd: 5, acc: 6, hnd: 7, drf: 6),
                                        body: .cheese, specialty: "Best grip in the corners", medalsToUnlock: 4)
    public static let duck = CarBuild(id: "duck", name: "Rubber Duck", tag: "Bath-time speed demon", ratings: .init(spd: 4, acc: 6, hnd: 6, drf: 8),
                                      body: .duck, specialty: "Balanced, and a duck", medalsToUnlock: 5)
    public static let hotdog = CarBuild(id: "hotdog", name: "Hot Dog", tag: "Relish the corners", ratings: .init(spd: 7, acc: 4, hnd: 5, drf: 8),
                                        body: .hotdog, specialty: "Slow to get going (it's a hot dog)", medalsToUnlock: 7)
    /// The web game's "lambo" (id kept there for saved times); a procedural body here, no licensed model.
    public static let vortex = CarBuild(id: "vortex", name: "Vortex GT", tag: "Wedge-nosed hypercar", ratings: .init(spd: 7, acc: 6, hnd: 5, drf: 6),
                                        body: .vortex, specialty: "Quick, but wide in corners", medalsToUnlock: 8)
    public static let toaster = CarBuild(id: "toaster", name: "Toaster", tag: "Pops at the finish", ratings: .init(spd: 7, acc: 7, hnd: 4, drf: 6),
                                         body: .toaster, specialty: "Quick off the line, slow in corners", medalsToUnlock: 10)
    public static let chicken = CarBuild(id: "chicken", name: "Fried Chicken", tag: "Extra crispy, extra fast", ratings: .init(spd: 7, acc: 6, hnd: 6, drf: 5),
                                         body: .chicken, specialty: "Balanced and extra crispy: the reward car", medalsToUnlock: 12)

    public static let all: [CarBuild] = [.formula, .wedge, .mouse, .cheese, .duck, .hotdog, .vortex, .toaster, .chicken]
    public static func byID(_ id: String) -> CarBuild? { all.first { $0.id == id } }
}
