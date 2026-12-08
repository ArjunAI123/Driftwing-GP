import Foundation
import RealityKit
import Metal
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
import ApexCore
import ApexUI

let args = CommandLine.arguments
let trackID = args.count > 1 ? args[1] : Courses.redRock
let seconds = args.count > 2 ? Double(args[2]) ?? 5 : 5
let outPath = args.count > 3 ? args[3] : "shot.png"
let car = args.count > 4 ? CarBuild.byID(args[4]) ?? .formula : .formula
let color = args.count > 5 ? args[5] : "#ffcf1a"
let W = 1600, H = 900

MainActor.assumeIsolated {
    do {
        let (root, camera) = SceneSnapshot.make(trackID: trackID, car: car, color: color, seconds: seconds)
        let renderer = try RealityRenderer()
        renderer.entities.append(root)
        renderer.activeCamera = camera
        let device = MTLCreateSystemDefaultDevice()!
        let desc = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .bgra8Unorm_srgb, width: W, height: H, mipmapped: false)
        desc.usage = [.renderTarget, .shaderRead]; desc.storageMode = .shared
        let tex = device.makeTexture(descriptor: desc)!
        let output = try RealityRenderer.CameraOutput(.singleProjection(colorTexture: tex))
        var done = false
        // a few frames so materials and lighting settle
        for k in 0..<4 {
            try renderer.updateAndRender(deltaTime: 1.0 / 60, cameraOutput: output, onComplete: { _ in if k == 3 { done = true } })
        }
        let deadline = Date().addingTimeInterval(20)
        while !done && Date() < deadline { RunLoop.main.run(until: Date().addingTimeInterval(0.05)) }
        var bytes = [UInt8](repeating: 0, count: W * H * 4)
        tex.getBytes(&bytes, bytesPerRow: W * 4, from: MTLRegionMake2D(0, 0, W, H), mipmapLevel: 0)
        let cs = CGColorSpace(name: CGColorSpace.sRGB)!
        let ctx = CGContext(data: &bytes, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: cs,
                            bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        let img = ctx.makeImage()!
        let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: outPath) as CFURL, UTType.png.identifier as CFString, 1, nil)!
        CGImageDestinationAddImage(dest, img, nil); CGImageDestinationFinalize(dest)
        print("wrote \(outPath) (\(trackID) at \(seconds) s, done=\(done))")
    } catch { print("render failed: \(error)"); exit(1) }
}
