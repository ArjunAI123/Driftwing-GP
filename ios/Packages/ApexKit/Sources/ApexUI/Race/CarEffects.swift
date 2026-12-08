import Foundation
import RealityKit
import simd
#if canImport(ApexCore)
import ApexCore
#endif

/// Live details on the player's car, after the web game's `animateCar`: a boost flame, brake lights
/// that glow when the autopilot slows for a corner, front wheels that turn with the steering, and a
/// soft shadow on the road.
@MainActor final class CarEffects {
    private let flame = Entity()
    private var lights: [ModelEntity] = []
    private var frontWheels: [(e: Entity, base: simd_quatf)] = []
    private var braking = false
    private let lightOn = UnlitMaterial(color: PlatformColor(hex: "#ff3a2e"))
    private let lightOff = SimpleMaterial(color: PlatformColor(hex: "#5a1014"), roughness: 0.35, isMetallic: false)
    private var steer: Float = 0

    init(car: Entity) {
        let b = car.visualBounds(relativeTo: car)
        let ext = b.extents
        // soft contact shadow under every part of the car
        func walk(_ e: Entity) {
            if e is ModelEntity { e.components.set(GroundingShadowComponent(castsShadow: true)) }
            for c in e.children { walk(c) }
        }
        walk(car)
        // brake lights on the tail (the models' noses point along −Z, so the tail is at max z)
        for side: Float in [-1, 1] {
            let l = ModelEntity(mesh: .generateBox(width: max(0.22, ext.x * 0.16), height: 0.13, depth: 0.06, cornerRadius: 0.02), materials: [lightOff])
            l.position = [side * ext.x * 0.3, b.min.y + max(0.45, ext.y * 0.3), b.max.z + 0.02]
            car.addChild(l); lights.append(l)
        }
        // the boost flame, from the middle of the tail
        var p = ParticleEmitterComponent()
        p.emitterShape = .sphere
        p.emitterShapeSize = [0.12, 0.12, 0.12]
        p.birthDirection = .local
        p.emissionDirection = [0, 0, 1]
        p.speed = 7
        p.speedVariation = 2
        p.mainEmitter.birthRate = 420
        p.mainEmitter.lifeSpan = 0.2
        p.mainEmitter.lifeSpanVariation = 0.06
        p.mainEmitter.size = 0.34
        p.mainEmitter.sizeMultiplierAtEndOfLifespan = 0.15
        p.mainEmitter.color = .evolving(start: .single(PlatformColor(hex: "#ffe58a")), end: .single(PlatformColor(hex: "#ff3d1a")))
        p.mainEmitter.blendMode = .additive
        p.isEmitting = false
        flame.components.set(p)
        flame.position = [0, b.min.y + max(0.4, ext.y * 0.28), b.max.z + 0.15]
        car.addChild(flame)
        // front wheels, found by name (CarModel names them)
        func wheels(_ e: Entity) {
            if e.name == "wheel", e.position.z < 0 { frontWheels.append((e, e.orientation)) }
            for c in e.children { wheels(c) }
        }
        wheels(car)
    }

    func update(boosting: Bool, braking now: Bool, steer s: Double, dt: Float) {
        if var p = flame.components[ParticleEmitterComponent.self], p.isEmitting != boosting {
            p.isEmitting = boosting; flame.components.set(p)
        }
        if now != braking {
            braking = now
            for l in lights { l.model?.materials = [now ? lightOn : lightOff] }
        }
        steer += (Float(s) - steer) * min(1, dt * 12)
        let turn = simd_quatf(angle: -steer * 0.45, axis: [0, 1, 0])
        for w in frontWheels { w.e.orientation = turn * w.base }
    }
}
