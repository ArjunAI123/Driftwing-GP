import Foundation
import RealityKit
import simd
import CoreGraphics
import CoreText
import Metal
#if canImport(ApexCore)
import ApexCore
#endif

// Scenery and surface detail for the race scene, after the web game's scenery kit (src/scenery/_kit.js):
// textured road and ground, props scattered beside the track by course theme, a far ring of mountains
// or towers, clouds or stars, a glowing sun, a grandstand at the start and roadside signs that show the
// formulas the lessons teach. Everything is generated here (no image or model files) and seeded by the
// course id, so a course looks the same every race.

/// Deterministic random numbers (xorshift), seeded from a string.
struct SceneRNG {
    private var s: UInt64
    init(_ seed: String) {
        var h: UInt64 = 1469598103934665603
        for b in seed.utf8 { h = (h ^ UInt64(b)) &* 1099511628211 }
        s = h | 1
    }
    mutating func next() -> Float { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return Float(s >> 40) / Float(1 << 24) }
    mutating func range(_ a: Float, _ b: Float) -> Float { a + (b - a) * next() }
    mutating func pick<T>(_ a: [T]) -> T { a[min(a.count - 1, Int(next() * Float(a.count)))] }
}

// MARK: - textures and materials

@MainActor enum SceneTextures {
    /// Tiles textures across big surfaces.
    static let repeatSampler: MaterialParameters.Texture.Sampler = {
        let d = MTLSamplerDescriptor()
        d.sAddressMode = .repeat; d.tAddressMode = .repeat
        d.minFilter = .linear; d.magFilter = .linear; d.mipFilter = .linear; d.maxAnisotropy = 8
        return .init(d)
    }()

    private static var cache: [String: TextureResource] = [:]

    /// Makes a texture from RGBA pixels drawn by `draw(x, y) -> (r, g, b, a)` in 0…1.
    static func pixels(_ key: String, w: Int, h: Int, _ draw: (Int, Int) -> SIMD4<Float>) -> TextureResource? {
        if let t = cache[key] { return t }
        var buf = [UInt8](repeating: 0, count: w * h * 4)
        for y in 0..<h {
            for x in 0..<w {
                let c = simd_clamp(draw(x, y), SIMD4(repeating: 0), SIMD4(repeating: 1)) * 255
                let o = (y * w + x) * 4
                buf[o] = UInt8(c.x); buf[o + 1] = UInt8(c.y); buf[o + 2] = UInt8(c.z); buf[o + 3] = UInt8(c.w)
            }
        }
        guard let t = image(buf, w: w, h: h).flatMap({ try? TextureResource(image: $0, options: .init(semantic: .color)) }) else { return nil }
        cache[key] = t
        return t
    }

    private static func image(_ buf: [UInt8], w: Int, h: Int) -> CGImage? {
        // the buffer is straight (not premultiplied) alpha
        var buf = buf
        for o in stride(from: 0, to: buf.count, by: 4) where buf[o + 3] < 255 {
            let a = UInt16(buf[o + 3])
            buf[o] = UInt8(UInt16(buf[o]) * a / 255); buf[o + 1] = UInt8(UInt16(buf[o + 1]) * a / 255); buf[o + 2] = UInt8(UInt16(buf[o + 2]) * a / 255)
        }
        let data = Data(buf) as CFData
        guard let provider = CGDataProvider(data: data) else { return nil }
        return CGImage(width: w, height: h, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: w * 4,
                       space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
                       provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
    }

    /// Tileable value noise in 0…1 (wraps every `period` cells).
    static func noise(_ x: Float, _ y: Float, period: Int, seed: UInt32) -> Float {
        func hash(_ i: Int, _ j: Int) -> Float {
            var h = UInt32(truncatingIfNeeded: ((i % period + period) % period) &* 374761393 &+ ((j % period + period) % period) &* 668265263) ^ seed
            h = (h ^ (h >> 13)) &* 1274126177
            return Float(h & 0xffff) / 65535
        }
        let xi = Int(floor(x)), yi = Int(floor(y)), fx = x - floor(x), fy = y - floor(y)
        let sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
        let a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
        return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy
    }

    /// Grey grain for tinting: asphalt (fine speckle) or ground (soft patches and grain).
    static func grain(_ kind: String) -> TextureResource? {
        let n = 256
        return pixels("grain-" + kind, w: n, h: n) { x, y in
            let u = Float(x) / Float(n), v = Float(y) / Float(n)
            var g: Float
            if kind == "asphalt" {
                g = 0.84 + 0.10 * noise(u * 8, v * 8, period: 8, seed: 11) + 0.06 * noise(u * 64, v * 64, period: 64, seed: 5)
                let s = noise(u * 128, v * 128, period: 128, seed: 9)
                if s > 0.86 { g += 0.18 } else if s < 0.1 { g -= 0.14 }
            } else {
                g = 0.72 + 0.22 * noise(u * 4, v * 4, period: 4, seed: 3) + 0.10 * noise(u * 16, v * 16, period: 16, seed: 7)
                    + 0.08 * noise(u * 64, v * 64, period: 64, seed: 13)
            }
            return SIMD4(g, g, g, 1)
        }
    }

    /// Arrows pointing down the track (boost pads, glider panels): `fg` chevrons on `bg`.
    static func chevrons(_ bg: String, _ fg: String) -> TextureResource? {
        let n = 128, b = PlatformColor(hex: bg).rgba, f = PlatformColor(hex: fg).rgba
        return pixels("chev-\(bg)-\(fg)", w: n, h: n) { x, y in
            let u = abs(Float(x) / Float(n) - 0.5) * 2         // 0 in the middle, 1 at the edges
            let v = 1 - Float(y) / Float(n)                    // along the track (texture v runs bottom-up)
            let k = (v - u * 0.45).truncatingRemainder(dividingBy: 1)
            let on = (k < 0 ? k + 1 : k) < 0.32 && u < 0.86
            let edge: Float = u > 0.93 ? 0.85 : 1
            let c = on ? f : b
            return SIMD4(c.x * edge, c.y * edge, c.z * edge, 1)
        }
    }

    /// A soft round glow, white in the middle and clear at the edge (sun halo).
    static func glow() -> TextureResource? {
        let n = 128
        return pixels("glow", w: n, h: n) { x, y in
            let dx = (Float(x) + 0.5) / Float(n) * 2 - 1, dy = (Float(y) + 0.5) / Float(n) * 2 - 1
            let r = min(1, sqrt(dx * dx + dy * dy))
            let core: Float = r < 0.16 ? 1 : max(0, 1 - (r - 0.16) / 0.06)
            let halo = pow(max(0, 1 - r), 2.4) * 0.55
            let a = min(1, core + halo)
            return SIMD4(1, 0.97, 0.86, a)
        }
    }

    /// Lit windows for towers: a grid of panes, some lit.
    static func windows(lit: String) -> TextureResource? {
        let n = 128, c = PlatformColor(hex: lit).rgba
        return pixels("win-" + lit, w: n, h: n) { x, y in
            let cx = x % 16, cy = y % 16
            if cx < 3 || cy < 4 { return SIMD4(0.16, 0.17, 0.2, 1) }
            let on = noise(Float(x / 16) + 0.5, Float(y / 16) + 0.5, period: 8, seed: 21) > 0.55
            return on ? SIMD4(c.x, c.y, c.z, 1) : SIMD4(0.3, 0.34, 0.42, 1)
        }
    }

    /// A road sign: big centred text on a coloured board with a border.
    static func sign(_ text: String, bg: String, fg: String) -> TextureResource? {
        let key = "sign-\(text)-\(bg)-\(fg)"
        if let t = cache[key] { return t }
        let w = 1024, h = 256
        guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                                  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        ctx.setFillColor(PlatformColor(hex: fg).cgColor); ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
        ctx.setFillColor(PlatformColor(hex: bg).cgColor); ctx.fill(CGRect(x: 14, y: 14, width: w - 28, height: h - 28))
        var size: CGFloat = 112
        var line: CTLine
        repeat {
            let font = CTFontCreateWithName("AvenirNext-Heavy" as CFString, size, nil)
            let attrs: [NSAttributedString.Key: Any] = [NSAttributedString.Key(kCTFontAttributeName as String): font,
                                                        NSAttributedString.Key(kCTForegroundColorAttributeName as String): PlatformColor(hex: fg).cgColor]
            line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attrs))
            size -= 6
        } while CTLineGetTypographicBounds(line, nil, nil, nil) > Double(w - 90) && size > 30
        var ascent: CGFloat = 0, descent: CGFloat = 0
        let tw = CGFloat(CTLineGetTypographicBounds(line, &ascent, &descent, nil))
        ctx.textPosition = CGPoint(x: (CGFloat(w) - tw) / 2, y: (CGFloat(h) - ascent + descent) / 2)
        CTLineDraw(line, ctx)
        guard let img = ctx.makeImage(), let t = try? TextureResource(image: img, options: .init(semantic: .color)) else { return nil }
        cache[key] = t
        return t
    }

    static func tiled(_ tex: TextureResource?, tint: String, rough: Float) -> RealityKit.Material {
        guard let tex else { return SimpleMaterial(color: PlatformColor(hex: tint), roughness: .float(rough), isMetallic: false) }
        var m = PhysicallyBasedMaterial()
        m.baseColor = .init(tint: PlatformColor(hex: tint), texture: .init(tex, sampler: repeatSampler))
        m.roughness = .init(floatLiteral: rough)
        m.metallic = .init(floatLiteral: 0)
        return m
    }

    static let clampSampler: MaterialParameters.Texture.Sampler = {
        let d = MTLSamplerDescriptor()
        d.sAddressMode = .clampToEdge; d.tAddressMode = .clampToEdge
        d.minFilter = .linear; d.magFilter = .linear
        return .init(d)
    }()

    static func unlitTexture(_ tex: TextureResource?, fallback: String, transparent: Bool = false, clamp: Bool = false, tile: Bool = false) -> RealityKit.Material {
        guard let tex else { return UnlitMaterial(color: PlatformColor(hex: fallback)) }
        var m = UnlitMaterial()
        m.color = .init(tint: .white, texture: clamp ? .init(tex, sampler: clampSampler) : tile ? .init(tex, sampler: repeatSampler) : .init(tex))
        if transparent { m.blending = .transparent(opacity: .init(floatLiteral: 1)) }
        return m
    }
}

extension PlatformColor {
    var rgba: SIMD4<Float> {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        usingColorSpaceIfNeeded.getRed(&r, green: &g, blue: &b, alpha: &a)
        return SIMD4(Float(r), Float(g), Float(b), Float(a))
    }
    /// Blends towards `o` by `t` (0 = self).
    func mixed(_ o: PlatformColor, _ t: Float) -> PlatformColor {
        let a = rgba, b = o.rgba, c = a + (b - a) * t
        return PlatformColor(red: CGFloat(c.x), green: CGFloat(c.y), blue: CGFloat(c.z), alpha: 1)
    }
    var hexString: String {
        let c = rgba * 255
        return String(format: "#%02x%02x%02x", Int(c.x.rounded()), Int(c.y.rounded()), Int(c.z.rounded()))
    }
}

// MARK: - low-poly shapes (flat shaded, like the web scenery)

extension RaceScene.MeshBuilder {
    mutating func tri(_ a: SIMD3<Float>, _ b: SIMD3<Float>, _ c: SIMD3<Float>) {
        var n = simd_cross(b - a, c - a)
        let l = simd_length(n); guard l > 1e-6 else { return }
        n /= l
        let base = UInt32(pos.count)
        pos += [a, b, c]; nrm += [n, n, n]
        uv += [SIMD2(0, 0), SIMD2(1, 0), SIMD2(0.5, 1)]
        idx += [base, base + 1, base + 2]
    }

    /// A box of size `s` standing on `base` (bottom centre), turned by `yaw` about the vertical.
    mutating func box(_ base: SIMD3<Float>, _ s: SIMD3<Float>, yaw: Float = 0) {
        let c = cos(yaw), sn = sin(yaw)
        func P(_ x: Float, _ y: Float, _ z: Float) -> SIMD3<Float> {
            base + SIMD3(x * c - z * sn, y, x * sn + z * c)
        }
        let hx = s.x / 2, hz = s.z / 2, h = s.y
        let p = [P(-hx, 0, -hz), P(hx, 0, -hz), P(hx, 0, hz), P(-hx, 0, hz), P(-hx, h, -hz), P(hx, h, -hz), P(hx, h, hz), P(-hx, h, hz)]
        let faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
        for (a, b, cc, d) in faces {
            let n = simd_normalize(simd_cross(p[b] - p[a], p[d] - p[a]))
            quad(p[a], p[b], p[cc], p[d], n, uv: (SIMD2(0, 0), SIMD2(s.x / 8, 0), SIMD2(s.x / 8, h / 8), SIMD2(0, h / 8)))
        }
    }

    /// A cone or a frustum (`top` > 0) with `sides` faces.
    mutating func cone(_ base: SIMD3<Float>, r: Float, h: Float, sides: Int = 7, top: Float = 0, yaw: Float = 0) {
        for k in 0..<sides {
            let a0 = yaw + Float(k) / Float(sides) * 2 * .pi, a1 = yaw + Float(k + 1) / Float(sides) * 2 * .pi
            let b0 = base + SIMD3(cos(a0) * r, 0, sin(a0) * r), b1 = base + SIMD3(cos(a1) * r, 0, sin(a1) * r)
            if top <= 0 {
                tri(b0, base + SIMD3(0, h, 0), b1)
            } else {
                let t0 = base + SIMD3(cos(a0) * top, h, sin(a0) * top), t1 = base + SIMD3(cos(a1) * top, h, sin(a1) * top)
                tri(b0, t0, b1); tri(b1, t0, t1)
                tri(t0, base + SIMD3(0, h, 0), t1)
            }
        }
    }

    /// A lumpy low-poly blob (tree crowns, rocks, asteroids, clouds): a squashed sphere with jitter.
    mutating func blob(_ c: SIMD3<Float>, _ s: SIMD3<Float>, rng: inout SceneRNG, lon: Int = 7, lat: Int = 5, jitter: Float = 0.14) {
        var ring: [[SIMD3<Float>]] = []
        for j in 0...lat {
            let t = Float(j) / Float(lat) * .pi - .pi / 2
            var row: [SIMD3<Float>] = []
            for k in 0..<lon {
                let a = Float(k) / Float(lon) * 2 * .pi
                let jj: Float = (j == 0 || j == lat) ? 1 : 1 + rng.range(-jitter, jitter)
                row.append(c + SIMD3(cos(t) * cos(a) * s.x, sin(t) * s.y, cos(t) * sin(a) * s.z) * jj)
            }
            ring.append(row)
        }
        for j in 0..<lat {
            for k in 0..<lon {
                let a = ring[j][k], b = ring[j][(k + 1) % lon], cc = ring[j + 1][(k + 1) % lon], d = ring[j + 1][k]
                if j > 0 { tri(a, d, b) }
                if j < lat - 1 { tri(b, d, cc) }
            }
        }
    }

    /// A tall pointed crystal (two pyramids), leaning by `lean`.
    mutating func crystal(_ base: SIMD3<Float>, r: Float, h: Float, yaw: Float, lean: SIMD2<Float>) {
        let sides = 5, mid = base + SIMD3(lean.x, h * 0.72, lean.y), tip = base + SIMD3(lean.x * 1.4, h, lean.y * 1.4)
        for k in 0..<sides {
            let a0 = yaw + Float(k) / Float(sides) * 2 * .pi, a1 = yaw + Float(k + 1) / Float(sides) * 2 * .pi
            let b0 = base + SIMD3(cos(a0) * r * 0.6, 0, sin(a0) * r * 0.6), b1 = base + SIMD3(cos(a1) * r * 0.6, 0, sin(a1) * r * 0.6)
            let m0 = mid + SIMD3(cos(a0) * r, 0, sin(a0) * r), m1 = mid + SIMD3(cos(a1) * r, 0, sin(a1) * r)
            tri(b0, m0, b1); tri(b1, m0, m1); tri(m0, tip, m1)
        }
    }
}

// MARK: - where things can go

/// Collects scenery geometry into one mesh per colour (lit or glowing), so the scene stays cheap to draw.
@MainActor final class DressingParts {
    var lit: [String: RaceScene.MeshBuilder] = [:], glow: [String: RaceScene.MeshBuilder] = [:]
    func add(_ hex: String, glowing: Bool = false, _ f: (inout RaceScene.MeshBuilder) -> Void) {
        if glowing { var b = glow.removeValue(forKey: hex) ?? .init(); f(&b); glow[hex] = b }
        else { var b = lit.removeValue(forKey: hex) ?? .init(); f(&b); lit[hex] = b }
    }
}

/// Answers "how far is this spot from the road?" quickly, from a grid of track samples.
struct RoadClearance {
    private var cells: [Int64: [Int]] = [:]
    private let T: Track
    private let cell: Float = 40
    init(_ T: Track) {
        self.T = T
        var i = 0
        while i < T.N {
            cells[key(T.px[i], T.pz[i]), default: []].append(i)
            i += 2
        }
    }
    private func key(_ x: Float, _ z: Float) -> Int64 { Int64(floor(x / cell)) &* 73856093 ^ Int64(floor(z / cell)) &* 19349663 }
    /// Horizontal distance to the nearest road centre point (capped at 120 m), and that point's height.
    func nearest(_ x: Float, _ z: Float) -> (d: Float, y: Float) {
        var best: Float = 120 * 120, by: Float = 0
        let cx = Int64(floor(x / cell)), cz = Int64(floor(z / cell))
        for dx in -3...3 {
            for dz in -3...3 {
                guard let list = cells[(cx + Int64(dx)) &* 73856093 ^ (cz + Int64(dz)) &* 19349663] else { continue }
                for i in list {
                    let ddx = T.px[i] - x, ddz = T.pz[i] - z, d2 = ddx * ddx + ddz * ddz
                    if d2 < best { best = d2; by = T.py[i] }
                }
            }
        }
        return (sqrt(best), by)
    }
}

// MARK: - the dressing

@MainActor enum SceneDressing {
    enum Prop { case pine, roundTree, palm, rock, mesa, cactus, tower, crystal, dome, tent, coral, asteroid, flower, lavaRock, snowPine }
    enum Far { case mountains, mesas, skyline, volcanoes, peaks, spires, none }

    struct Look {
        var props: [Prop]
        var far: Far
        var count: Int
        var night: Bool
        var clouds: Bool
        var accent: [String]          // props' bright colours (flowers, crystals, coral, windows, crowd)
    }

    static func look(_ t: TrackTheme) -> Look {
        switch t {
        case .canyon: return Look(props: [.rock, .rock, .cactus, .mesa], far: .mesas, count: 90, night: false, clouds: true, accent: ["#ffcf1a", "#e85d2a"])
        case .jungle: return Look(props: [.roundTree, .roundTree, .pine, .rock, .palm], far: .mountains, count: 320, night: false, clouds: true, accent: ["#ff5fa2", "#ffcf1a"])
        case .metro: return Look(props: [.tower, .tower, .roundTree], far: .skyline, count: 70, night: false, clouds: true, accent: ["#ffe9a8", "#9fd3ff"])
        case .sunset: return Look(props: [.tower, .roundTree, .palm], far: .skyline, count: 70, night: false, clouds: true, accent: ["#ffd08a", "#ff9e66"])
        case .neon: return Look(props: [.crystal, .tower], far: .spires, count: 70, night: true, clouds: false, accent: ["#25e6ff", "#ff2bd6", "#b48cff"])
        case .lava: return Look(props: [.lavaRock, .lavaRock, .rock], far: .volcanoes, count: 90, night: true, clouds: false, accent: ["#ff6a2a", "#ffcf1a"])
        case .arcade: return Look(props: [.crystal, .dome], far: .spires, count: 70, night: true, clouds: false, accent: ["#ff2bd6", "#25e6ff", "#ffe14a"])
        case .backyard: return Look(props: [.roundTree, .flower, .flower, .rock], far: .mountains, count: 220, night: false, clouds: true, accent: ["#ff5f5f", "#ffcf1a", "#b48cff", "#ffffff"])
        case .falls: return Look(props: [.pine, .pine, .rock, .roundTree], far: .mountains, count: 260, night: false, clouds: true, accent: ["#ffffff"])
        case .diner: return Look(props: [.roundTree, .palm, .tower], far: .mountains, count: 90, night: false, clouds: true, accent: ["#ff7fbf", "#7fd6ff", "#ffe14a"])
        case .cinema: return Look(props: [.dome, .tower], far: .spires, count: 50, night: true, clouds: false, accent: ["#ffd24a", "#c8323f"])
        case .reef: return Look(props: [.coral, .coral, .rock], far: .peaks, count: 110, night: false, clouds: false, accent: ["#ff6f91", "#ffb347", "#b48cff", "#5ff2c8"])
        case .space: return Look(props: [.asteroid, .asteroid], far: .none, count: 60, night: true, clouds: false, accent: ["#9fd3ff"])
        case .pc: return Look(props: [.tower, .crystal], far: .spires, count: 60, night: true, clouds: false, accent: ["#25e6ff", "#5ff27a"])
        case .rainbow: return Look(props: [.crystal, .crystal], far: .spires, count: 70, night: true, clouds: false, accent: ["#ff5f5f", "#ffcf1a", "#5ff27a", "#25e6ff", "#b48cff"])
        case .depths: return Look(props: [.rock, .coral, .mesa], far: .mesas, count: 90, night: false, clouds: false, accent: ["#ffb347", "#5ff2c8"])
        case .bazaar: return Look(props: [.dome, .tent, .palm, .palm], far: .mesas, count: 100, night: false, clouds: true, accent: ["#e85d2a", "#2a9de8", "#ffcf1a"])
        case .starpeak: return Look(props: [.snowPine, .snowPine, .rock], far: .peaks, count: 240, night: true, clouds: false, accent: ["#9fd3ff"])
        }
    }

    /// Everything the scene adds around the track.
    static func build(_ T: Track, _ pal: ThemePalette) -> Entity {
        let root = Entity()
        let L = look(T.def.theme)
        var rng = SceneRNG(T.def.id)
        let clear = RoadClearance(T)
        let b = T.bounds
        let centre = SIMD3(Float(b.minX + b.maxX) / 2, Float(T.groundY), Float(b.minZ + b.maxZ) / 2)
        let span = Float(max(b.maxX - b.minX, b.maxZ - b.minZ)) / 2
        let parts = DressingParts()
        let ground = PlatformColor(hex: pal.ground), horizon = PlatformColor(hex: pal.horizon)
        let hazardFloor = T.hazard != nil
        let hw = Float(T.hw)

        // 1. props beside the track
        var made = 0, tries = 0
        let want = L.count + Int(span / 12)
        while made < want && tries < want * 14 {
            tries += 1
            var x = centre.x + rng.range(-1, 1) * (span + 220), z = centre.z + rng.range(-1, 1) * (span + 220)
            if rng.next() < 0.6 {
                // most props go within ~90 m of the road, where they pass the camera
                let i = Int(rng.next() * Float(T.N - 1)), side: Float = rng.next() < 0.5 ? -1 : 1
                let off = hw + rng.range(12, 95)
                x = T.px[i] + T.rx[i] * side * off; z = T.pz[i] + T.rz[i] * side * off
            }
            let near = clear.nearest(x, z)
            let kind = rng.pick(L.props)
            let size = rng.range(0.7, 1.35)
            let r: Float = kind == .mesa || kind == .tower ? 22 * size : 7 * size
            guard near.d > hw + 9 + r else { continue }
            // hazard floors (lava, water) only get rocks; nothing tall right under a high road
            if hazardFloor && kind != .rock && kind != .lavaRock && kind != .asteroid { continue }
            var gy = Float(T.groundY)
            if kind == .asteroid { gy = near.y + rng.range(-30, 40) }
            if near.d < 60 && near.y - Float(T.groundY) > 8 && kind != .asteroid && (kind == .tower || kind == .mesa) { continue }
            place(kind, SIMD3(x, gy, z), size: size, rng: &rng, look: L, pal: pal, parts: parts)
            made += 1
        }

        // 2. far ring: mountains, mesas, towers, hazed towards the horizon colour
        if L.far != .none {
            let n = 46
            for k in 0..<n {
                let a = Float(k) / Float(n) * 2 * .pi + rng.range(-0.05, 0.05)
                let rad = span + rng.range(650, 1150)
                let p = SIMD3(centre.x + cos(a) * rad, Float(T.groundY) - 2, centre.z + sin(a) * rad)
                let haze = rng.range(0.35, 0.6)
                switch L.far {
                case .mountains, .peaks:
                    let h = rng.range(160, 380), r = h * rng.range(0.9, 1.4)
                    parts.add(ground.mixed(PlatformColor(hex: "#5a6a78"), 0.4).mixed(horizon, haze).hexString) { $0.cone(p, r: r, h: h, sides: 6, yaw: rng.range(0, 6)) }
                    if L.far == .peaks || h > 300 {
                        parts.add(PlatformColor(hex: "#f4f7fb").mixed(horizon, haze * 0.5).hexString) { $0.cone(p + SIMD3(0, h * 0.72, 0), r: r * 0.28, h: h * 0.28, sides: 6, yaw: 0) }
                    }
                case .mesas:
                    let h = rng.range(60, 170), w = rng.range(120, 260)
                    parts.add(PlatformColor(hex: pal.wall).mixed(horizon, haze).hexString) { $0.cone(p, r: w, h: h, sides: 7, top: w * 0.82, yaw: rng.range(0, 6)) }
                case .skyline:
                    let h = rng.range(90, 420), w = rng.range(40, 90)
                    parts.add(PlatformColor(hex: "#7a8aa4").mixed(horizon, haze).hexString) { $0.box(p, SIMD3(w, h, w * rng.range(0.7, 1.3)), yaw: rng.range(0, 6)) }
                case .volcanoes:
                    let h = rng.range(180, 360), r = h * 1.3
                    parts.add(PlatformColor(hex: "#2a1612").mixed(horizon, haze * 0.4).hexString) { $0.cone(p, r: r, h: h, sides: 7, top: r * 0.14, yaw: rng.range(0, 6)) }
                    if k % 3 == 0 { parts.add("#ff6a2a", glowing: true) { $0.cone(p + SIMD3(0, h - 1, 0), r: r * 0.14, h: 6, sides: 7, top: r * 0.02, yaw: 0) } }
                case .spires:
                    let h = rng.range(120, 460), w = rng.range(26, 60)
                    parts.add(PlatformColor(hex: pal.pillar).mixed(horizon, haze * 0.5).hexString) { $0.box(p, SIMD3(w, h, w), yaw: rng.range(0, 6)) }
                    parts.add(rng.pick(L.accent), glowing: true) { $0.box(p + SIMD3(0, h, 0), SIMD3(w * 1.05, 4, w * 1.05), yaw: 0) }
                case .none: break
                }
            }
        }

        // 3. sky extras: clouds by day, stars by night
        if L.clouds {
            for _ in 0..<26 {
                let a = rng.range(0, 2 * .pi), rad = rng.range(1400, 3000)
                let c = SIMD3(centre.x + cos(a) * rad, rng.range(320, 700), centre.z + sin(a) * rad)
                for _ in 0..<Int(rng.range(3, 6)) {
                    let o = SIMD3(rng.range(-90, 90), rng.range(-10, 20), rng.range(-50, 50))
                    let s = SIMD3(rng.range(60, 120), rng.range(22, 40), rng.range(40, 80))
                    parts.add("#ffffff", glowing: true) { $0.blob(c + o, s, rng: &rng, lon: 7, lat: 4, jitter: 0.12) }
                }
            }
        }
        if L.night {
            for _ in 0..<420 {
                let a = rng.range(0, 2 * .pi), el = asin(rng.range(0.08, 1))
                let d = SIMD3(cos(el) * cos(a), sin(el), cos(el) * sin(a)), p = d * 3700
                let s = rng.range(3, 8)
                let t1 = simd_normalize(simd_cross(d, abs(d.y) > 0.9 ? SIMD3<Float>(1, 0, 0) : SIMD3<Float>(0, 1, 0))) * s, t2 = simd_cross(d, t1)
                parts.add(rng.next() > 0.85 ? "#ffe9b0" : "#e8f0ff", glowing: true) { $0.quad(p - t1 - t2, p + t1 - t2, p + t1 + t2, p - t1 + t2, -d) }
            }
        }

        // 4. grandstand by the start line, and formula signs at the gates
        grandstand(T, clear: clear, rng: &rng, look: L, parts: parts)
        signs(T, clear: clear, root: root)

        for (hex, mb) in parts.lit {
            if let m = mb.mesh("dress") { root.addChild(ModelEntity(mesh: m, materials: [SimpleMaterial(color: PlatformColor(hex: hex), roughness: 0.9, isMetallic: false)])) }
        }
        for (hex, mb) in parts.glow {
            if let m = mb.mesh("dress-glow") { root.addChild(ModelEntity(mesh: m, materials: [UnlitMaterial(color: PlatformColor(hex: hex))])) }
        }
        return root
    }

    private static func place(_ kind: Prop, _ p: SIMD3<Float>, size: Float, rng: inout SceneRNG, look L: Look, pal: ThemePalette, parts: DressingParts) {
        let yaw = rng.range(0, 2 * .pi)
        switch kind {
        case .pine, .snowPine:
            let h = (12 + rng.range(0, 9)) * size
            parts.add("#5a3b26") { $0.box(p, SIMD3(1.2, 3, 1.2), yaw: yaw) }
            parts.add(kind == .snowPine ? "#2f5a48" : PlatformColor(hex: "#2f6b33").mixed(PlatformColor(hex: pal.ground), 0.25).hexString) {
                $0.cone(p + SIMD3(0, 2, 0), r: h * 0.36, h: h, sides: 7, yaw: yaw)
            }
            if kind == .snowPine { parts.add("#f4f7fb") { $0.cone(p + SIMD3(0, 2 + h * 0.62, 0), r: h * 0.16, h: h * 0.38, sides: 7, yaw: yaw) } }
        case .roundTree:
            let h = (9 + rng.range(0, 7)) * size
            parts.add("#5a3b26") { $0.box(p, SIMD3(1.3, h * 0.55, 1.3), yaw: yaw) }
            parts.add(rng.pick(["#3f8a35", "#4f9a3a", "#2f7a3a"])) { $0.blob(p + SIMD3(0, h * 0.75, 0), SIMD3(h * 0.5, h * 0.42, h * 0.5), rng: &rng) }
        case .palm:
            let h = (10 + rng.range(0, 5)) * size, lean = SIMD3(rng.range(-1.5, 1.5), 0, rng.range(-1.5, 1.5))
            parts.add("#9a7a52") { $0.cone(p, r: 0.6, h: h, sides: 5, top: 0.4, yaw: yaw) }
            let top = p + SIMD3(0, h, 0) + lean
            for k in 0..<6 {
                let a = yaw + Float(k) / 6 * 2 * .pi, d = SIMD3(cos(a), 0, sin(a))
                let side = simd_cross(d, SIMD3(0, 1, 0)) * 0.9
                parts.add("#3f9a3a") { $0.tri(top, top + d * 5.5 + side + SIMD3(0, -2.2, 0), top + d * 5.5 - side + SIMD3(0, -2.2, 0)) }
            }
        case .rock, .lavaRock:
            let s = SIMD3(rng.range(2, 5), rng.range(1.2, 3.2), rng.range(2, 5)) * size
            parts.add(kind == .lavaRock ? "#2a1a16" : PlatformColor(hex: pal.wall).mixed(PlatformColor(hex: "#6a6a6a"), 0.35).hexString) {
                $0.blob(p + SIMD3(0, s.y * 0.35, 0), s, rng: &rng, lon: 6, lat: 4, jitter: 0.22)
            }
            if kind == .lavaRock && rng.next() > 0.6 { parts.add("#ff6a2a", glowing: true) { $0.blob(p + SIMD3(0, s.y * 0.2, 0), s * SIMD3(0.5, 0.35, 0.5), rng: &rng, lon: 5, lat: 3, jitter: 0.1) } }
        case .mesa:
            let h = rng.range(18, 45) * size, w = rng.range(18, 34) * size
            parts.add(PlatformColor(hex: pal.wall).hexString) { $0.cone(p, r: w, h: h, sides: 7, top: w * 0.78, yaw: yaw) }
            parts.add(PlatformColor(hex: pal.wall).mixed(PlatformColor(hex: "#ffffff"), 0.12).hexString) { $0.cone(p + SIMD3(0, h, 0), r: w * 0.78, h: 1.2, sides: 7, top: w * 0.7, yaw: yaw) }
        case .cactus:
            let h = rng.range(4, 7) * size
            parts.add("#3f7a3a") {
                $0.box(p, SIMD3(0.9, h, 0.9), yaw: yaw)
                let arm = SIMD3(cos(yaw), 0, sin(yaw))
                $0.box(p + arm * 1.1 + SIMD3(0, h * 0.45, 0), SIMD3(0.7, h * 0.35, 0.7), yaw: yaw)
                $0.box(p - arm * 1.0 + SIMD3(0, h * 0.3, 0), SIMD3(0.7, h * 0.3, 0.7), yaw: yaw)
            }
        case .tower:
            let h = rng.range(24, 90) * size, w = rng.range(14, 26) * size
            parts.add(rng.pick(["#8a94a6", "#a8b0bf", "#6f7a8c", PlatformColor(hex: pal.pillar).hexString])) { $0.box(p, SIMD3(w, h, w * rng.range(0.7, 1.2)), yaw: yaw) }
            // a lit band near the top and a roof light
            parts.add(rng.pick(L.accent), glowing: true) { $0.box(p + SIMD3(0, h * 0.82, 0), SIMD3(w * 1.02, 1.4, w * 1.02 * 0.95), yaw: yaw) }
        case .crystal:
            let h = rng.range(10, 30) * size
            parts.add(rng.pick(L.accent), glowing: true) { $0.crystal(p, r: h * 0.12, h: h, yaw: yaw, lean: SIMD2(rng.range(-2, 2), rng.range(-2, 2))) }
            parts.add(PlatformColor(hex: pal.pillar).hexString) { $0.cone(p, r: h * 0.22, h: 1.5, sides: 6, top: h * 0.16, yaw: yaw) }
        case .dome:
            let r = rng.range(6, 12) * size
            parts.add(rng.pick(["#f4ead8", "#e8d2a8", PlatformColor(hex: pal.wall).hexString])) { $0.cone(p, r: r, h: r * 0.9, sides: 8, top: r * 0.92, yaw: yaw) }
            parts.add(rng.pick(L.accent)) { $0.blob(p + SIMD3(0, r * 0.9, 0), SIMD3(r * 0.9, r * 0.75, r * 0.9), rng: &rng, lon: 8, lat: 5, jitter: 0) }
        case .tent:
            let r = rng.range(4, 7) * size
            parts.add(rng.pick(L.accent)) { $0.cone(p, r: r, h: r * 1.3, sides: 6, yaw: yaw) }
        case .coral:
            let h = rng.range(6, 16) * size, col = rng.pick(L.accent)
            parts.add(col) {
                for k in 0..<5 {
                    let a = yaw + Float(k) * 1.3, o = SIMD3(cos(a), 0, sin(a)) * rng.range(0, 3.5)
                    $0.cone(p + o, r: rng.range(0.8, 1.6), h: h * rng.range(0.6, 1.1), sides: 5, top: 0.6, yaw: a)
                }
            }
        case .asteroid:
            let s = rng.range(3, 12) * size
            parts.add("#6f6a66") { $0.blob(p, SIMD3(s, s * rng.range(0.6, 0.9), s * rng.range(0.7, 1)), rng: &rng, lon: 6, lat: 4, jitter: 0.25) }
        case .flower:
            let h = rng.range(5, 10) * size
            parts.add("#3f8a35") { $0.box(p, SIMD3(0.5, h, 0.5), yaw: yaw) }
            parts.add(rng.pick(L.accent)) { $0.blob(p + SIMD3(0, h, 0), SIMD3(2.6, 0.8, 2.6) * size, rng: &rng, lon: 7, lat: 3, jitter: 0.05) }
            parts.add("#ffcf1a") { $0.blob(p + SIMD3(0, h + 0.5, 0), SIMD3(0.9, 0.5, 0.9) * size, rng: &rng, lon: 6, lat: 3, jitter: 0) }
        }
    }

    /// A stepped grandstand beside the start line, full of a colourful crowd.
    private static func grandstand(_ T: Track, clear: RoadClearance, rng: inout SceneRNG, look L: Look, parts: DressingParts) {
        let i0 = T.isSprint ? min(T.N - 1, 30) : 0
        let p = SIMD3(T.px[i0], T.py[i0], T.pz[i0]), f = simd_normalize(SIMD3(T.tx[i0], 0, T.tz[i0]))
        let r = simd_normalize(SIMD3(-f.z, 0, f.x))
        let hw = Float(T.hw), len: Float = 46, depth: Float = 14
        for side: Float in [1, -1] {
            let out = r * side
            let base = p + out * (hw + 6)
            // the whole footprint must be clear of other parts of the track
            var ok = true
            for a in stride(from: -len / 2, through: len / 2, by: 6) {
                for d in stride(from: Float(0), through: depth, by: 3.5) {
                    let q = base + f * a + out * d
                    if d > 0 && clear.nearest(q.x, q.z).d < hw + 3 { ok = false }
                }
            }
            guard ok else { continue }
            let yaw = atan2(out.z, out.x) + .pi / 2
            let gy = Float(T.groundY)
            let tiers = 6
            parts.add("#c9ccd2") { mb in
                // a solid block under the stand down to the ground, then the steps
                mb.box(SIMD3(base.x, gy, base.z) + out * (depth / 2), SIMD3(len, max(0.5, p.y - gy), depth), yaw: yaw)
                for k in 0..<tiers {
                    let d = Float(k) * depth / Float(tiers)
                    mb.box(base + out * (d + depth / Float(tiers) / 2) + SIMD3(0, 0, 0), SIMD3(len, 1.2 + Float(k) * 1.3, depth / Float(tiers)), yaw: yaw)
                }
            }
            // roof on posts
            parts.add("#e8ecf2") { mb in
                mb.box(base + out * (depth / 2) + SIMD3(0, 1.2 + Float(tiers) * 1.3 + 5, 0), SIMD3(len + 2, 0.6, depth + 2), yaw: yaw)
                for a: Float in [-len / 2, 0, len / 2] { mb.box(base + f * a + out * depth, SIMD3(0.6, 1.2 + Float(tiers) * 1.3 + 5, 0.6), yaw: yaw) }
            }
            // the crowd: little figures in bright colours
            let colours = ["#e8433a", "#2a9de8", "#ffcf1a", "#5fc04a", "#ff7fbf", "#f4f4f4", "#b48cff"]
            for k in 0..<tiers {
                let d = Float(k) * depth / Float(tiers) + depth / Float(tiers) / 2
                let top = 1.2 + Float(k) * 1.3
                var a = -len / 2 + 1
                while a < len / 2 - 1 {
                    if rng.next() > 0.12 {
                        let q = base + f * (a + rng.range(-0.2, 0.2)) + out * d + SIMD3(0, top, 0)
                        parts.add(rng.pick(colours)) { $0.box(q, SIMD3(0.6, 1.0 + rng.range(-0.1, 0.2), 0.5), yaw: yaw) }
                        parts.add("#e9c2a0") { $0.box(q + SIMD3(0, 1.1, 0), SIMD3(0.4, 0.4, 0.4), yaw: yaw) }
                    }
                    a += 1.1
                }
            }
            return
        }
    }

    /// Facts from the lessons, on boards beside the road.
    static let facts = [
        "SPEED = DISTANCE ÷ TIME", "1 m/s = 3.6 km/h", "ACCELERATION = Δv ÷ t", "STOPPING: v² ÷ 2a",
        "PLANET APEX: g = 24 m/s²", "ENERGY = ½ m v²", "CORNERS: a = v² ÷ r", "RINGS: +50% SPEED",
        "DISTANCE = SPEED × TIME", "EARTH: g = 9.8 m/s²",
    ]

    private static func signs(_ T: Track, clear: RoadClearance, root: Entity) {
        let hw = Float(T.hw)
        var rng = SceneRNG(T.def.id + "-signs")
        let colours: [(String, String)] = [("#14213d", "#ffcf1a"), ("#ffcf1a", "#14213d"), ("#f4f7fb", "#e8433a"), ("#1f6f4a", "#f4f7fb")]
        var placed = 0
        let gates = T.cps.isEmpty ? Array(stride(from: 200, to: T.N, by: 400)) : T.cps
        for (k, gi) in gates.enumerated() where placed < 8 {
            let i = (gi - 40 + T.N) % T.N       // a little before the gate, so it's in view on the way in
            if T.flag[i] & (TrackFlag.gap | TrackFlag.noWalls) != 0 { continue }
            let p = SIMD3(T.px[i], T.py[i], T.pz[i]), f = simd_normalize(SIMD3(T.tx[i], 0, T.tz[i]))
            let r = simd_normalize(SIMD3(-f.z, 0, f.x)), side: Float = k % 2 == 0 ? 1 : -1
            let at = p + r * side * (hw + 4.5)
            guard clear.nearest(at.x, at.z).d > hw + 2.5 else { continue }
            let (bg, fg) = rng.pick(colours)
            let text = facts[(placed + Int(rng.next() * 3)) % facts.count]
            let w: Float = 12, h: Float = 3
            let board = ModelEntity(mesh: .generatePlane(width: w, height: h), materials: [SceneTextures.unlitTexture(SceneTextures.sign(text, bg: bg, fg: fg), fallback: bg)])
            let back = ModelEntity(mesh: .generateBox(width: w + 0.3, height: h + 0.3, depth: 0.25), materials: [SimpleMaterial(color: PlatformColor(hex: "#2a2d36"), roughness: 0.8, isMetallic: false)])
            let holder = Entity()
            board.position = [0, 4.2, 0]; back.position = [0, 4.2, -0.16]
            holder.addChild(back); holder.addChild(board)
            for x: Float in [-w / 2 + 1, w / 2 - 1] {
                let post = ModelEntity(mesh: .generateBox(width: 0.35, height: 4.2, depth: 0.35), materials: [SimpleMaterial(color: PlatformColor(hex: "#5a5f6a"), roughness: 0.6, isMetallic: true)])
                post.position = [x, 2.1, -0.16]
                holder.addChild(post)
            }
            // face the oncoming car, turned a little towards the road
            let face = simd_normalize(-f + r * side * -0.45)
            let yaw = atan2(face.x, face.z)
            holder.transform = Transform(scale: .one, rotation: simd_quatf(angle: yaw, axis: [0, 1, 0]), translation: at)
            root.addChild(holder)
            placed += 1
        }
    }

    /// The sun (or moon by night): a glowing billboard far away in the light's direction.
    static func sun(_ dir: SIMD3<Float>, night: Bool) -> Entity {
        let e = ModelEntity(mesh: .generatePlane(width: night ? 300 : 760, height: night ? 300 : 760), materials: [SceneTextures.unlitTexture(SceneTextures.glow(), fallback: "#fff6d0", transparent: true)])
        e.position = simd_normalize(dir) * 3500
        e.components.set(BillboardComponent())
        return e
    }
}
