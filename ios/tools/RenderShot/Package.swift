// swift-tools-version:6.0
import PackageDescription

// Renders race frames offscreen on a Mac (RealityRenderer), for checking the 3D scene and for
// App Store screenshots. Usage: swift run RenderShot <track-id> <seconds> <out.png> [car] [color]
let package = Package(
    name: "RenderShot",
    platforms: [.macOS(.v15)],
    dependencies: [.package(path: "../../Packages/ApexKit")],
    targets: [.executableTarget(name: "RenderShot", dependencies: [.product(name: "ApexUI", package: "ApexKit"), .product(name: "ApexCore", package: "ApexKit")])],
    swiftLanguageModes: [.v5]
)
