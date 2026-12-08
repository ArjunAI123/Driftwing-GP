import Foundation
import RealityKit
import simd
#if canImport(ApexCore)
import ApexCore
#endif
#if os(macOS)
import AppKit
typealias PlatformColor = NSColor
#else
import UIKit
typealias PlatformColor = UIColor
#endif

extension PlatformColor {
    /// RGB components need an RGB colour space on macOS.
    var usingColorSpaceIfNeeded: PlatformColor {
        #if os(macOS)
        return usingColorSpace(.sRGB) ?? self
        #else
        return self
        #endif
    }

    convenience init(hex: String, alpha: CGFloat = 1) {
        var v: UInt64 = 0
        Scanner(string: hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&v)
        self.init(red: CGFloat((v >> 16) & 0xff) / 255, green: CGFloat((v >> 8) & 0xff) / 255, blue: CGFloat(v & 0xff) / 255, alpha: alpha)
    }
}

/// Colours per course theme (from the web themes, simplified).
struct ThemePalette {
    var sky: String, horizon: String, ground: String, wall: String, road: String, pillar: String
    static func of(_ t: TrackTheme) -> ThemePalette {
        switch t {
        case .canyon: return .init(sky: "#2f6fc4", horizon: "#f4cfa0", ground: "#c0622f", wall: "#8a3f22", road: "#3a3a40", pillar: "#9c4a24")
        case .jungle: return .init(sky: "#3f8fb5", horizon: "#cfe9c2", ground: "#2f6b33", wall: "#6f8a5a", road: "#3b3d3a", pillar: "#7d8c6a")
        case .metro: return .init(sky: "#163c7a", horizon: "#a8cdee", ground: "#2c323c", wall: "#9aa4b5", road: "#2b2e35", pillar: "#59606e")
        case .sunset: return .init(sky: "#2b3f80", horizon: "#ff9e66", ground: "#6a7038", wall: "#d0d4dc", road: "#34343c", pillar: "#7a6a5a")
        case .neon: return .init(sky: "#090b1f", horizon: "#4a2a7a", ground: "#10122a", wall: "#25e6ff", road: "#1b1d2a", pillar: "#2a2d4a")
        case .lava: return .init(sky: "#2a0f12", horizon: "#ff6a2a", ground: "#3a1a10", wall: "#5a3a30", road: "#2e2a2a", pillar: "#4a2a20")
        // the rest from the web scenery themes (top, horizon, ground, wall, road, concrete)
        case .arcade: return .init(sky: "#05020f", horizon: "#4a0c7a", ground: "#0a0718", wall: "#ff2bd6", road: "#140f26", pillar: "#221a3a")
        case .backyard: return .init(sky: "#3f9ae8", horizon: "#d8f0ff", ground: "#5fb03a", wall: "#f4f1ea", road: "#4a4a52", pillar: "#c9b89a")
        case .falls: return .init(sky: "#4a8ad0", horizon: "#dff2f0", ground: "#2f8fb0", wall: "#e8e2d2", road: "#3e3a36", pillar: "#8a8a7a")
        case .diner: return .init(sky: "#3fa8ff", horizon: "#ffe4f2", ground: "#7fcf5a", wall: "#ffffff", road: "#3a3a44", pillar: "#f2c9a0")
        case .cinema: return .init(sky: "#0a0608", horizon: "#24100e", ground: "#4a0f16", wall: "#c8323f", road: "#2a2226", pillar: "#3a2a2a")
        case .reef: return .init(sky: "#0b3a66", horizon: "#1f8fb0", ground: "#d9c79a", wall: "#e8f6ff", road: "#2f3a44", pillar: "#7fa8b0")
        case .space: return .init(sky: "#000006", horizon: "#0a1030", ground: "#000000", wall: "#dfe4ec", road: "#262a34", pillar: "#596273")
        case .pc: return .init(sky: "#060a1a", horizon: "#14245a", ground: "#0a0f1a", wall: "#25e6ff", road: "#1a1f2b", pillar: "#1a2030")
        case .rainbow: return .init(sky: "#05021a", horizon: "#2a1a6a", ground: "#0a0820", wall: "#b48cff", road: "#120a22", pillar: "#2a1f55")
        case .depths: return .init(sky: "#35577e", horizon: "#e9c38e", ground: "#9b7a52", wall: "#ece4d6", road: "#3b3631", pillar: "#a78d6c")
        case .bazaar: return .init(sky: "#3f8fe0", horizon: "#ffd9a0", ground: "#f6efe4", wall: "#e8d2a8", road: "#6a4f3a", pillar: "#c9a477")
        case .starpeak: return .init(sky: "#050818", horizon: "#24325e", ground: "#d8e0f0", wall: "#d8e2f4", road: "#2a2d36", pillar: "#5a6478")
        }
    }
}

/// Builds and updates the 3D scene for one course.
@MainActor
final class RaceScene {
    let root = Entity()
    let carEntity: Entity
    let ghostEntity: Entity?
    let camera = Entity()
    private let track: Track
    private var camPos = SIMD3<Float>(0, 0, 0)
    private var camF = SIMD3<Float>(1, 0, 0)
    private var camU = SIMD3<Float>(0, 1, 0)
    private var fov: Float = 68
    private var ringEntities: [Entity] = []
    private let effects: CarEffects

    init(track T: Track, car: CarBuild, color: String, ghost: Ghost?) {
        self.track = T
        let pal = ThemePalette.of(T.def.theme)
        root.addChild(Self.sky(pal))
        root.addChild(Self.ground(T, pal))
        for e in Self.roadChunks(T, pal) { root.addChild(e) }
        for e in Self.gates(T) { root.addChild(e) }
        if !T.def.noPillars { root.addChild(Self.pillars(T, pal)) }
        for r in T.rings { let e = Self.ring(r); ringEntities.append(e); root.addChild(e) }
        if T.def.practice, T.isSprint { root.addChild(Self.finishBanner(T)) }
        root.addChild(SceneDressing.build(T, pal))
        carEntity = CarModel.make(car.body, color: color, ghost: false)
        root.addChild(carEntity)
        effects = CarEffects(car: carEntity)
        if let g = ghost {
            let e = CarModel.make(CarBuild.byID(g.carID)?.body ?? .formula, color: "#9fd3ff", ghost: true)
            root.addChild(e); ghostEntity = e
        } else { ghostEntity = nil }
        // light: a lowish sun (or a cool moon at night) with its glow in the sky, and a soft fill
        let night = SceneDressing.look(T.def.theme).night
        let sunDir = simd_normalize(SIMD3<Float>(0.55, night ? 0.5 : 0.42, 0.62))
        let sun = DirectionalLight()
        sun.light.intensity = night ? 1900 : 3400
        sun.light.color = night ? PlatformColor(hex: "#c8d8ff") : PlatformColor(hex: "#fff2dc")
        sun.look(at: .zero, from: sunDir, relativeTo: nil); root.addChild(sun)
        root.addChild(SceneDressing.sun(sunDir, night: night))
        let fill = DirectionalLight(); fill.light.intensity = night ? 700 : 1000
        fill.light.color = PlatformColor(hex: pal.horizon).mixed(.white, 0.5)
        fill.look(at: .zero, from: [-0.6, 0.4, -0.5], relativeTo: nil); root.addChild(fill)
        camera.components.set(PerspectiveCameraComponent(near: 0.1, far: 6000, fieldOfViewInDegrees: 68))
        root.addChild(camera)
        let i = 0
        camPos = SIMD3(Float(T.px[i]) - Float(T.tx[i]) * 12, Float(T.py[i]) + 5, Float(T.pz[i]) - Float(T.tz[i]) * 12)
        camF = SIMD3(Float(T.tx[i]), Float(T.ty[i]), Float(T.tz[i]))
    }

    /// Poses the car, ghost and camera for this frame.
    func update(_ rc: RaceController, dt: Double) {
        let a = rc.alpha, p = rc.prev, c = rc.cur
        func L(_ x: Double, _ y: Double) -> Float { Float(x + (y - x) * a) }
        let pos = SIMD3(L(p.x, c.x), L(p.y, c.y), L(p.z, c.z))
        let f = simd_normalize(SIMD3(L(p.fx, c.fx), L(p.fy, c.fy), L(p.fz, c.fz)))
        let u = simd_normalize(SIMD3(L(p.ux, c.ux), L(p.uy, c.uy), L(p.uz, c.uz)))
        Self.pose(carEntity, pos, f, u)
        if let g = ghostEntity, let ghost = rc.ghost {
            if let gp = ghost.pose(at: rc.run.state.started ? rc.time : 0) {
                let gpos = SIMD3(Float(gp.x), Float(gp.y), Float(gp.z))
                Self.pose(g, gpos, simd_normalize(SIMD3(Float(gp.fx), Float(gp.fy), Float(gp.fz))), simd_normalize(SIMD3(Float(gp.ux), Float(gp.uy), Float(gp.uz))))
                g.isEnabled = simd_distance_squared(gpos, pos) > 4
            } else { g.isEnabled = false }
        }
        updateCamera(Float(dt), pos, f, u, speed: Float(c.speed), air: !c.ground, boost: c.boostT > 0)
        effects.update(boosting: c.boostT > 0 || c.ringT > 0, braking: rc.braking, steer: rc.steerShown, dt: Float(dt))
        let t = Float(c.time)
        for (k, e) in ringEntities.enumerated() {
            let got = c.ringHit[k] == c.lap
            e.scale = SIMD3(repeating: got ? 0.85 : 1 + 0.03 * sin(t * 3 + Float(k)))
        }
    }

    /// The chase camera (`updateCamera` from the web game).
    private func updateCamera(_ dt: Float, _ pos: SIMD3<Float>, _ f: SIMD3<Float>, _ u: SIMD3<Float>, speed: Float, air: Bool, boost: Bool) {
        let kf = 1 - exp(-dt * (air ? 2.2 : 7)), ku = 1 - exp(-dt * (air ? 1.5 : 3.2))
        camF = simd_normalize(camF + (f - camF) * kf)
        camU = simd_normalize(camU + (u - camU) * ku)
        let back = 8.6 + min(2.5, speed * 0.018)
        let want = pos - camF * back + camU * 3.0
        camPos += (want - camPos) * (1 - exp(-dt * 14))
        let look = pos + camF * 5 + camU * 1.2
        let up = simd_normalize(SIMD3<Float>(0, 1, 0) * 0.75 + camU * 0.25)
        camera.look(at: look, from: camPos, upVector: up, relativeTo: nil)
        let target: Float = 68 + min(18, speed * 0.17) + (boost ? 6 : 0)
        fov += (target - fov) * (1 - exp(-dt * 4))
        camera.components[PerspectiveCameraComponent.self]?.fieldOfViewInDegrees = fov
    }

    /// Orients a model whose nose points along −Z with forward `f` and up `u`.
    static func pose(_ e: Entity, _ p: SIMD3<Float>, _ f: SIMD3<Float>, _ u0: SIMD3<Float>) {
        let right = simd_normalize(simd_cross(f, u0)), up = simd_cross(right, f)
        let m = float4x4(columns: (SIMD4(right, 0), SIMD4(up, 0), SIMD4(-f, 0), SIMD4(p, 1)))
        e.transform = Transform(matrix: m)
    }

    // MARK: meshes

    static func material(_ hex: String, rough: Float = 0.85, metal: Bool = false) -> SimpleMaterial {
        SimpleMaterial(color: PlatformColor(hex: hex), roughness: .float(rough), isMetallic: metal)
    }

    struct MeshBuilder {
        var pos: [SIMD3<Float>] = [], nrm: [SIMD3<Float>] = [], uv: [SIMD2<Float>] = [], idx: [UInt32] = []
        /// Corners in order round the quad; the triangles are wound so the face points along `n`
        /// (RealityKit culls back faces). `uv` gives texture coordinates for the four corners.
        mutating func quad(_ a: SIMD3<Float>, _ b: SIMD3<Float>, _ c: SIMD3<Float>, _ d: SIMD3<Float>, _ n: SIMD3<Float>,
                           uv q: (SIMD2<Float>, SIMD2<Float>, SIMD2<Float>, SIMD2<Float>) = (SIMD2(0, 0), SIMD2(1, 0), SIMD2(1, 1), SIMD2(0, 1))) {
            let base = UInt32(pos.count)
            pos += [a, b, c, d]; nrm += [n, n, n, n]; uv += [q.0, q.1, q.2, q.3]
            if simd_dot(simd_cross(b - a, c - a), n) >= 0 {
                idx += [base, base + 1, base + 2, base, base + 2, base + 3]
            } else {
                idx += [base, base + 2, base + 1, base, base + 3, base + 2]
            }
        }
        @MainActor func mesh(_ name: String) -> MeshResource? {
            guard !idx.isEmpty else { return nil }
            var d = MeshDescriptor(name: name)
            d.positions = MeshBuffers.Positions(pos)
            d.normals = MeshBuffers.Normals(nrm)
            if uv.count == pos.count { d.textureCoordinates = MeshBuffers.TextureCoordinates(uv) }
            d.primitives = .triangles(idx)
            return try? MeshResource.generate(from: [d])
        }
    }

    private static func v(_ T: Track, _ i: Int) -> (p: SIMD3<Float>, r: SIMD3<Float>, u: SIMD3<Float>) {
        (SIMD3(T.px[i], T.py[i], T.pz[i]), SIMD3(T.rx[i], T.ry[i], T.rz[i]), SIMD3(T.ux[i], T.uy[i], T.uz[i]))
    }

    /// Road, edge stripes, walls, pads and panels, one entity per 256 m chunk.
    static func roadChunks(_ T: Track, _ pal: ThemePalette) -> [Entity] {
        let hw = Float(T.hw), N = T.N, chunk = 256
        var out: [Entity] = []
        var start = 0
        while start < N {
            let end = min(N, start + chunk)
            var road = MeshBuilder(), red = MeshBuilder(), white = MeshBuilder(), wall = MeshBuilder(), pad = MeshBuilder(), panel = MeshBuilder(), dash = MeshBuilder()
            for i in start..<end {
                let j = (i + 1) % N
                if T.flag[i] & TrackFlag.gap != 0 || T.flag[j] & TrackFlag.gap != 0 { continue }
                let A = v(T, i), B = v(T, j)
                let aL = A.p - A.r * hw, aR = A.p + A.r * hw, bL = B.p - B.r * hw, bR = B.p + B.r * hw
                let va = T.dist[i] / 14, vb = (j == 0 ? T.dist[i] + Float(T.ds) : T.dist[j]) / 14
                road.quad(aL, bL, bR, aR, A.u, uv: (SIMD2(0, va), SIMD2(0, vb), SIMD2(1, vb), SIMD2(1, va)))
                // red/white kerb stripes, 4 m each, 0.8 m wide, just above the road
                let lift = A.u * 0.02, liftB = B.u * 0.02, sw: Float = 0.8
                let leftKerb = (aL + lift, bL + liftB, bL + B.r * sw + liftB, aL + A.r * sw + lift)
                let rightKerb = (aR - A.r * sw + lift, bR - B.r * sw + liftB, bR + liftB, aR + lift)
                if (i / 4) % 2 == 0 {
                    red.quad(leftKerb.0, leftKerb.1, leftKerb.2, leftKerb.3, A.u); red.quad(rightKerb.0, rightKerb.1, rightKerb.2, rightKerb.3, A.u)
                } else {
                    white.quad(leftKerb.0, leftKerb.1, leftKerb.2, leftKerb.3, A.u); white.quad(rightKerb.0, rightKerb.1, rightKerb.2, rightKerb.3, A.u)
                }
                if (i / 6) % 2 == 0 { dash.quad(A.p - A.r * 0.15 + lift, B.p - B.r * 0.15 + liftB, B.p + B.r * 0.15 + liftB, A.p + A.r * 0.15 + lift, A.u) }
                let pv = (va * 14 / 6, vb * 14 / 6)    // one chevron every 6 m
                let puv = (SIMD2<Float>(0, pv.0), SIMD2<Float>(0, pv.1), SIMD2<Float>(1, pv.1), SIMD2<Float>(1, pv.0))
                if T.flag[i] & TrackFlag.boost != 0 { pad.quad(A.p - A.r * (hw - 2) + lift * 2, B.p - B.r * (hw - 2) + liftB * 2, B.p + B.r * (hw - 2) + liftB * 2, A.p + A.r * (hw - 2) + lift * 2, A.u, uv: puv) }
                if T.flag[i] & TrackFlag.panel != 0 { panel.quad(A.p - A.r * (hw - 2) + lift * 2, B.p - B.r * (hw - 2) + liftB * 2, B.p + B.r * (hw - 2) + liftB * 2, A.p + A.r * (hw - 2) + lift * 2, A.u, uv: puv) }
                if T.flag[i] & TrackFlag.noWalls == 0 {
                    let h: Float = 1.1
                    wall.quad(aL, aL + A.u * h, bL + B.u * h, bL, A.r)          // left wall faces in (+right)
                    wall.quad(bR, bR + B.u * h, aR + A.u * h, aR, -A.r)         // right wall faces in
                }
                // underside, so the road is solid from below
                road.quad(aR - A.u * 0.6, bR - B.u * 0.6, bL - B.u * 0.6, aL - A.u * 0.6, -A.u)
            }
            let e = Entity()
            func add(_ b: MeshBuilder, _ name: String, _ m: any RealityKit.Material) {
                if let mesh = b.mesh(name) { e.addChild(ModelEntity(mesh: mesh, materials: [m])) }
            }
            add(road, "road", SceneTextures.tiled(SceneTextures.grain("asphalt"), tint: PlatformColor(hex: pal.road).mixed(.white, 0.06).hexString, rough: 0.95))
            add(red, "kerb-red", material("#d8262b")); add(white, "kerb-white", material("#f2f4f8"))
            add(dash, "centre", material("#e9e3c8"))
            add(wall, "wall", material(pal.wall))
            add(pad, "boost", SceneTextures.unlitTexture(SceneTextures.chevrons("#ffcf1a", "#e8762a"), fallback: "#ffcf1a", tile: true))
            add(panel, "panel", SceneTextures.unlitTexture(SceneTextures.chevrons("#39c6ff", "#1a5fd0"), fallback: "#39c6ff", tile: true))
            out.append(e)
            start = end
        }
        return out
    }

    static func gates(_ T: Track) -> [Entity] {
        var out: [Entity] = []
        let idxs = T.cps + (T.isSprint ? [] : [0])
        for (k, i) in idxs.enumerated() {
            let A = v(T, i), f = SIMD3(T.tx[i], T.ty[i], T.tz[i]), hw = Float(T.hw)
            let g = Entity()
            let col = k == idxs.count - 1 && !T.isSprint ? "#f2f4f8" : "#ffcf1a"
            let post = MeshResource.generateBox(width: 0.5, height: 6, depth: 0.5)
            let bar = MeshResource.generateBox(width: Float(T.hw) * 2 + 2, height: 0.6, depth: 0.5)
            let m = UnlitMaterial(color: PlatformColor(hex: col))
            let pl = ModelEntity(mesh: post, materials: [m]); pl.position = [-(hw + 0.8), 3, 0]
            let pr = ModelEntity(mesh: post, materials: [m]); pr.position = [hw + 0.8, 3, 0]
            let tb = ModelEntity(mesh: bar, materials: [m]); tb.position = [0, 6, 0]
            g.addChild(pl); g.addChild(pr); g.addChild(tb)
            pose(g, A.p, f, A.u)
            out.append(g)
        }
        return out
    }

    static func finishBanner(_ T: Track) -> Entity {
        let i = T.sprintEnd!, A = v(T, i), f = SIMD3(T.tx[i], T.ty[i], T.tz[i])
        let e = ModelEntity(mesh: .generateBox(width: Float(T.hw) * 2 + 3, height: 1.2, depth: 0.4), materials: [material("#f2f4f8")])
        let holder = Entity(); holder.addChild(e); e.position = [0, 7, 0]
        pose(holder, A.p, f, A.u)
        return holder
    }

    static func pillars(_ T: Track, _ pal: ThemePalette) -> Entity {
        var b = MeshBuilder()
        let gy = Float(T.groundY)
        var i = 0
        while i < T.N {
            defer { i += 30 }
            if T.flag[i] & TrackFlag.gap != 0 { continue }
            let top = T.py[i] - 0.6
            guard top - gy > 3 else { continue }
            let c = SIMD3(T.px[i], 0, T.pz[i]), s: Float = 0.9
            let corners = [SIMD3<Float>(-s, 0, -s), SIMD3(s, 0, -s), SIMD3(s, 0, s), SIMD3(-s, 0, s)]
            for k in 0..<4 {
                let a = c + corners[k], d = c + corners[(k + 1) % 4]
                let n = simd_normalize(SIMD3((a.x + d.x) / 2 - c.x, 0, (a.z + d.z) / 2 - c.z))
                b.quad(SIMD3(a.x, gy, a.z), SIMD3(a.x, top, a.z), SIMD3(d.x, top, d.z), SIMD3(d.x, gy, d.z), n)
            }
        }
        let e = Entity()
        if let m = b.mesh("pillars") { e.addChild(ModelEntity(mesh: m, materials: [material(pal.pillar)])) }
        return e
    }

    static func ground(_ T: Track, _ pal: ThemePalette) -> Entity {
        let b = T.bounds
        let w = Float(b.maxX - b.minX) + 3000, d = Float(b.maxZ - b.minZ) + 3000
        let mat: any RealityKit.Material
        switch T.hazard?.kind {
        // lava glows on its own; water is smooth and a little shiny
        case .lava?: mat = UnlitMaterial(color: PlatformColor(hex: "#e2470f"))
        case .water?: mat = SimpleMaterial(color: PlatformColor(hex: "#2f8fb0"), roughness: .float(0.15), isMetallic: false)
        case nil: mat = SceneTextures.tiled(SceneTextures.grain("ground"), tint: pal.ground, rough: 1)
        }
        // one big quad, its texture repeating every 60 m
        var g = MeshBuilder()
        let hx = w / 2, hz = d / 2, t: Float = 60
        g.quad([-hx, 0, -hz], [-hx, 0, hz], [hx, 0, hz], [hx, 0, -hz], [0, 1, 0],
               uv: (SIMD2(0, 0), SIMD2(0, d / t), SIMD2(w / t, d / t), SIMD2(w / t, 0)))
        let e = ModelEntity(mesh: g.mesh("ground") ?? .generatePlane(width: w, depth: d), materials: [mat])
        e.position = [Float(b.minX + b.maxX) / 2, Float(T.groundY), Float(b.minZ + b.maxZ) / 2]
        return e
    }

    /// A big inward-facing sphere with a smooth gradient: horizon colour low down, sky colour overhead.
    static func sky(_ pal: ThemePalette) -> Entity {
        let r: Float = 4000, segs = 32
        var lats: [Float] = [-1.571, -0.3, -0.05]
        var la: Float = 0.0
        while la < 1.5 { lats.append(la); la += 0.04 + la * 0.12 }
        lats.append(1.571)
        var b = MeshBuilder()
        func p(_ lat: Float, _ a: Float) -> SIMD3<Float> { SIMD3(cos(lat) * cos(a), sin(lat), cos(lat) * sin(a)) * r }
        func v(_ lat: Float) -> Float { max(0.002, min(0.998, lat / 1.571)) }   // texture row: 0 at the horizon, 1 overhead
        for k in 0..<(lats.count - 1) {
            let l0 = lats[k], l1 = lats[k + 1]
            for s in 0..<segs {
                let a0 = Float(s) / Float(segs) * 2 * .pi, a1 = Float(s + 1) / Float(segs) * 2 * .pi
                let n = -simd_normalize(p((l0 + l1) / 2, (a0 + a1) / 2))
                b.quad(p(l0, a0), p(l1, a0), p(l1, a1), p(l0, a1), n,
                       uv: (SIMD2(0.5, v(l0)), SIMD2(0.5, v(l1)), SIMD2(0.5, v(l1)), SIMD2(0.5, v(l0))))
            }
        }
        let skyC = PlatformColor(hex: pal.sky).rgba, hor = PlatformColor(hex: pal.horizon).rgba
        let tex = SceneTextures.pixels("sky-\(pal.sky)-\(pal.horizon)", w: 4, h: 256) { _, y in
            // CGImage rows run top-down; texture v runs bottom-up
            let t = 1 - (Float(y) + 0.5) / 256
            let k = sqrt(min(1, t / 0.75))
            return hor + (skyC - hor) * k
        }
        let e = Entity()
        if let m = b.mesh("sky") { e.addChild(ModelEntity(mesh: m, materials: [SceneTextures.unlitTexture(tex, fallback: pal.sky, clamp: true)])) }
        return e
    }

    /// A boost ring: a torus facing along the track.
    static func ring(_ r: Ring) -> Entity {
        var b = MeshBuilder()
        let R = Float(r.r), t: Float = 0.28, segs = 32, sides = 8
        func p(_ u: Float, _ v: Float) -> (SIMD3<Float>, SIMD3<Float>) {
            let c = SIMD3(cos(u) * R, sin(u) * R, 0), n = SIMD3(cos(u) * cos(v), sin(u) * cos(v), sin(v))
            return (c + n * t, n)
        }
        for s in 0..<segs {
            for k in 0..<sides {
                let u0 = Float(s) / Float(segs) * 2 * .pi, u1 = Float(s + 1) / Float(segs) * 2 * .pi
                let v0 = Float(k) / Float(sides) * 2 * .pi, v1 = Float(k + 1) / Float(sides) * 2 * .pi
                let a = p(u0, v0), bb = p(u1, v0), c = p(u1, v1), d = p(u0, v1)
                b.quad(a.0, bb.0, c.0, d.0, simd_normalize(a.1 + c.1))
            }
        }
        let e = Entity()
        if let m = b.mesh("ring") { e.addChild(ModelEntity(mesh: m, materials: [UnlitMaterial(color: PlatformColor(hex: "#ffcf1a"))])) }
        let n = SIMD3(Float(r.nx), Float(r.ny), Float(r.nz))
        let up: SIMD3<Float> = abs(n.y) > 0.9 ? [1, 0, 0] : [0, 1, 0]
        pose(e, SIMD3(Float(r.x), Float(r.y), Float(r.z)), n, up)
        return e
    }
}

/// The four ported cars, built from primitives (no third-party models). Nose along −Z, wheels on the ground at y = 0.
enum CarModel {
    @MainActor static func make(_ body: CarBuild.Body, color: String, ghost: Bool) -> Entity {
        let root = Entity()
        let alpha: CGFloat = ghost ? 0.4 : 1
        func mat(_ hex: String) -> RealityKit.Material {
            if ghost {
                var m = UnlitMaterial(color: PlatformColor(hex: hex, alpha: alpha))
                m.blending = .transparent(opacity: .init(floatLiteral: 0.4))
                return m
            }
            return SimpleMaterial(color: PlatformColor(hex: hex), roughness: 0.45, isMetallic: false)
        }
        func box(_ w: Float, _ h: Float, _ d: Float, _ at: SIMD3<Float>, _ hex: String, r: Float = 0.05, pitch: Float = 0) {
            let e = ModelEntity(mesh: .generateBox(width: w, height: h, depth: d, cornerRadius: r), materials: [mat(hex)])
            e.position = at; if pitch != 0 { e.orientation = simd_quatf(angle: pitch, axis: [1, 0, 0]) }; root.addChild(e)
        }
        /// A cylinder lying along the car (nose to tail).
        func rod(_ rad: Float, _ len: Float, _ at: SIMD3<Float>, _ hex: String) {
            let e = ModelEntity(mesh: .generateCylinder(height: len, radius: rad), materials: [mat(hex)])
            e.orientation = simd_quatf(angle: .pi / 2, axis: [1, 0, 0]); e.position = at; root.addChild(e)
        }
        func ball(_ rad: Float, _ at: SIMD3<Float>, _ hex: String) {
            let e = ModelEntity(mesh: .generateSphere(radius: rad), materials: [mat(hex)]); e.position = at; root.addChild(e)
        }
        func wheel(_ x: Float, _ z: Float, _ rad: Float, _ w: Float) {
            let e = ModelEntity(mesh: .generateCylinder(height: w, radius: rad), materials: [mat("#1c1d22")])
            e.orientation = simd_quatf(angle: .pi / 2, axis: [0, 0, 1]); e.position = [x, rad, z]; e.name = "wheel"; root.addChild(e)
        }
        let dark = "#22252c"
        switch body {
        case .formula, .mouse:
            box(0.8, 0.45, 3.4, [0, 0.45, -0.2], color)                 // tub and nose
            box(0.5, 0.6, 1.4, [0, 0.65, 0.9], color)                   // engine cover
            box(2.0, 0.06, 0.45, [0, 0.22, -1.95], dark, r: 0.02)       // front wing
            box(1.1, 0.08, 0.4, [0, 1.05, 1.75], dark, r: 0.02)         // rear wing
            box(0.06, 0.6, 0.5, [-0.55, 0.8, 1.75], dark, r: 0.01); box(0.06, 0.6, 0.5, [0.55, 0.8, 1.75], dark, r: 0.01)
            wheel(-0.9, -1.25, 0.36, 0.34); wheel(0.9, -1.25, 0.36, 0.34); wheel(-0.9, 1.25, 0.41, 0.44); wheel(0.9, 1.25, 0.41, 0.44)
            if body == .mouse {
                ball(0.32, [0, 1.05, 0.1], "#b8b8c0")                     // the driver
                ball(0.17, [-0.25, 1.38, 0.1], "#b8b8c0"); ball(0.17, [0.25, 1.38, 0.1], "#b8b8c0")
                ball(0.06, [0, 1.0, -0.22], "#ff8fa8")
            } else {
                ball(0.17, [0, 0.9, 0.05], "#f2f4f8")                    // helmet
            }
        case .wedge:
            box(1.9, 0.5, 4.3, [0, 0.55, 0], color, r: 0.12)
            box(1.4, 0.4, 1.7, [0, 0.98, 0.25], dark, r: 0.15)          // cabin glass
            box(1.7, 0.06, 0.35, [0, 1.05, 1.95], color, r: 0.02)       // spoiler
            wheel(-0.95, -1.35, 0.36, 0.32); wheel(0.95, -1.35, 0.36, 0.32); wheel(-0.95, 1.35, 0.38, 0.36); wheel(0.95, 1.35, 0.38, 0.36)
        case .duck:
            ball(1.05, [0, 1.05, 0.25], color)                           // body
            ball(0.6, [0, 1.95, -0.65], color)                           // head
            box(0.5, 0.18, 0.5, [0, 1.85, -1.3], "#ff8a1a", r: 0.08)    // beak
            ball(0.09, [-0.25, 2.12, -1.1], "#111111"); ball(0.09, [0.25, 2.12, -1.1], "#111111")
            wheel(-0.85, -0.8, 0.34, 0.3); wheel(0.85, -0.8, 0.34, 0.3); wheel(-0.85, 1.0, 0.34, 0.3); wheel(0.85, 1.0, 0.34, 0.3)
        case .cheese:
            box(1.9, 0.36, 4.0, [0, 0.5, 0], color, r: 0.06)            // chassis in the player's colour
            box(1.8, 0.5, 3.7, [0, 0.9, 0.1], "#ffcf3a", r: 0.04)       // the wedge: low at the nose,
            box(1.8, 0.14, 3.8, [0, 1.25, 0.1], "#ffd95a", r: 0.04, pitch: -0.16) // rising to the tail
            for (x, y, z) in [(-0.92, 0.92, -0.8), (0.92, 0.85, 0.5), (-0.92, 1.0, 1.2), (0.92, 1.05, -1.1), (0, 1.42, 0.9)] as [(Float, Float, Float)] {
                ball(0.2, [x, y, z], "#d9a514")                           // the holes
            }
            ball(0.2, [0, 1.55, -0.2], "#f2f4f8")                         // helmet
            wheel(-0.95, -1.3, 0.38, 0.34); wheel(0.95, -1.3, 0.38, 0.34); wheel(-0.95, 1.3, 0.4, 0.38); wheel(0.95, 1.3, 0.4, 0.38)
        case .hotdog:
            box(1.8, 0.16, 3.8, [0, 0.38, 0], color, r: 0.04)            // chassis plate
            box(0.62, 0.62, 4.0, [-0.5, 0.78, 0], "#e0a050", r: 0.28); box(0.62, 0.62, 4.0, [0.5, 0.78, 0], "#e0a050", r: 0.28) // the bun
            rod(0.36, 4.5, [0, 1.02, 0], "#b5482a")                        // the sausage
            for k in 0..<6 { box(0.5, 0.05, 0.16, [k % 2 == 0 ? -0.08 : 0.08, 1.4, -1.6 + Float(k) * 0.64], "#ffd21a", r: 0.02) } // mustard
            wheel(-0.9, -1.3, 0.36, 0.3); wheel(0.9, -1.3, 0.36, 0.3); wheel(-0.9, 1.3, 0.38, 0.34); wheel(0.9, 1.3, 0.38, 0.34)
        case .vortex:
            box(2.0, 0.42, 4.5, [0, 0.5, 0.1], color, r: 0.1)
            box(1.9, 0.12, 1.6, [0, 0.66, -1.55], color, r: 0.04, pitch: 0.2) // sloping nose
            box(1.15, 0.36, 1.6, [0, 0.86, 0.3], dark, r: 0.16)         // cabin glass
            box(0.25, 0.25, 1.2, [-0.98, 0.62, 0.7], dark, r: 0.05); box(0.25, 0.25, 1.2, [0.98, 0.62, 0.7], dark, r: 0.05) // side intakes
            box(1.9, 0.06, 0.42, [0, 1.15, 2.05], dark, r: 0.02)        // rear wing
            box(0.06, 0.4, 0.3, [-0.6, 0.92, 2.05], dark, r: 0.01); box(0.06, 0.4, 0.3, [0.6, 0.92, 2.05], dark, r: 0.01)
            wheel(-1.0, -1.4, 0.36, 0.32); wheel(1.0, -1.4, 0.36, 0.32); wheel(-1.0, 1.4, 0.4, 0.38); wheel(1.0, 1.4, 0.4, 0.38)
        case .toaster:
            box(1.8, 0.16, 2.9, [0, 0.36, 0], color, r: 0.04)            // chassis plate
            box(1.7, 1.25, 2.6, [0, 1.05, 0], "#c9ccd2", r: 0.22)       // the toaster
            box(0.34, 0.06, 1.8, [-0.4, 1.69, 0], "#22252c", r: 0.02); box(0.34, 0.06, 1.8, [0.4, 1.69, 0], "#22252c", r: 0.02) // slots
            box(0.24, 0.5, 1.5, [-0.4, 1.85, 0], "#d9a35a", r: 0.06); box(0.24, 0.5, 1.5, [0.4, 1.85, 0], "#d9a35a", r: 0.06)   // toast
            box(0.12, 0.2, 0.36, [0.9, 1.2, 0.6], color, r: 0.04)        // the lever
            wheel(-0.9, -0.95, 0.36, 0.3); wheel(0.9, -0.95, 0.36, 0.3); wheel(-0.9, 0.95, 0.36, 0.3); wheel(0.9, 0.95, 0.36, 0.3)
        case .chicken:
            box(1.8, 0.16, 3.6, [0, 0.36, 0], color, r: 0.04)            // chassis plate
            ball(0.95, [0, 1.15, 0.45], "#c27a2c")                       // the drumstick
            ball(0.72, [0, 1.05, -0.55], "#c9852f")
            rod(0.15, 1.3, [0, 1.0, -1.55], "#f2ead8")                   // the bone, sticking out the front
            ball(0.2, [-0.13, 1.0, -2.2], "#f2ead8"); ball(0.2, [0.13, 1.0, -2.2], "#f2ead8")
            for (x, y, z) in [(-0.7, 1.4, 0.6), (0.6, 1.6, 0.2), (0.0, 1.95, 0.5), (-0.4, 1.5, -0.6), (0.5, 1.3, -0.7)] as [(Float, Float, Float)] {
                ball(0.22, [x, y, z], "#a35f1e")                          // crispy bits
            }
            wheel(-0.9, -1.2, 0.36, 0.3); wheel(0.9, -1.2, 0.36, 0.3); wheel(-0.9, 1.2, 0.38, 0.34); wheel(0.9, 1.2, 0.38, 0.34)
        }
        return root
    }
}

/// For offscreen renders (`tools/RenderShot`): builds a course's scene and lets the bot drive it
/// for `seconds` (after the countdown), so the car and chase camera are where they'd be in a race.
@MainActor public enum SceneSnapshot {
    public static func make(trackID: String, car: CarBuild, color: String, seconds: Double) -> (root: Entity, camera: Entity) {
        let T = Courses.track(trackID)
        var s = ControlSettings(); s.steeringAssist = 1; s.mode = .touch
        let rc = RaceController(mode: .race(RaceRun(track: T, car: car, laps: 1, params: Autopilot.raceParams), goalTime: nil, medals: nil), settings: s, ghost: nil, units: .ms)
        let scene = RaceScene(track: T, car: car, color: color, ghost: nil)
        var t = 0.0
        while t < seconds + 1.6 { rc.advance(1.0 / 60); scene.update(rc, dt: 1.0 / 60); t += 1.0 / 60 }
        if ProcessInfo.processInfo.environment["APEX_DEBUG_CAMERA"] != nil {
            print("camera", scene.camera.position, "car", scene.carEntity.position, "dist", simd_distance(scene.camera.position, scene.carEntity.position), "speed", rc.cur.speed)
        }
        return (scene.root, scene.camera)
    }
}
