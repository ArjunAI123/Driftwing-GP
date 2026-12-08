// swift-tools-version:6.0
import PackageDescription

// Shared code for Formula Labs Education: STEM Racing. ApexCore and ApexLearn are Foundation-only so they
// build and test on a Mac with `swift test`; ApexUI adds SwiftUI + RealityKit.
let package = Package(
    name: "ApexKit",
    defaultLocalization: "en",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [
        .library(name: "ApexCore", targets: ["ApexCore"]),
        .library(name: "ApexLearn", targets: ["ApexLearn"]),
        .library(name: "ApexUI", targets: ["ApexUI"]),
    ],
    targets: [
        .target(name: "ApexCore"),
        .target(name: "ApexLearn", dependencies: ["ApexCore"], resources: [.process("Resources")]),
        .target(name: "ApexUI", dependencies: ["ApexCore", "ApexLearn"]),
        .testTarget(name: "ApexCoreTests", dependencies: ["ApexCore"], resources: [.copy("Fixtures")]),
        .testTarget(name: "ApexLearnTests", dependencies: ["ApexLearn", "ApexCore"]),
    ],
    swiftLanguageModes: [.v5]
)
