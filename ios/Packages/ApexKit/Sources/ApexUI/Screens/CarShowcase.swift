import SwiftUI
import RealityKit
#if canImport(ApexCore)
import ApexCore
#endif

/// Holds the turntable's entities between SwiftUI updates.
@MainActor
final class ShowcaseHolder: ObservableObject {
    let pivot = Entity()
    var car: Entity?
    var shown = ""
    var angle: Float = 0.6
    var subscription: EventSubscription?
    deinit { subscription?.cancel() }
}

/// The chosen car turning slowly on a lit podium: the same procedural models the races use.
struct CarShowcase: View {
    let car: CarBuild
    let color: String
    @StateObject private var holder = ShowcaseHolder()

    var body: some View {
        RealityView { content in
            let root = Entity()
            // podium: a low disc with a bright rim
            let podium = ModelEntity(mesh: .generateCylinder(height: 0.3, radius: 3.2), materials: [SimpleMaterial(color: PlatformColor(hex: "#1c2233"), roughness: 0.5, isMetallic: false)])
            podium.position = [0, -0.15, 0]
            let rim = ModelEntity(mesh: .generateCylinder(height: 0.06, radius: 3.32), materials: [UnlitMaterial(color: PlatformColor(hex: "#ffcf1a"))])
            rim.position = [0, -0.27, 0]
            root.addChild(rim); root.addChild(podium)
            root.addChild(holder.pivot)
            let key = DirectionalLight(); key.light.intensity = 3600
            key.look(at: .zero, from: [2, 4, 3], relativeTo: nil); root.addChild(key)
            let fill = DirectionalLight(); fill.light.intensity = 1400; fill.light.color = PlatformColor(hex: "#9fc4ff")
            fill.look(at: .zero, from: [-3, 1.5, -2], relativeTo: nil); root.addChild(fill)
            let cam = Entity()
            cam.components.set(PerspectiveCameraComponent(near: 0.1, far: 100, fieldOfViewInDegrees: 34))
            cam.look(at: [0, 0.6, 0], from: [0, 3.4, 14], relativeTo: nil)
            root.addChild(cam)
            content.add(root)
            #if os(iOS)
            content.camera = .virtual
            #endif
            show(car, color)
            let h = holder
            holder.subscription = content.subscribe(to: SceneEvents.Update.self) { e in
                MainActor.assumeIsolated {
                    h.angle += Float(e.deltaTime) * 0.5
                    h.pivot.orientation = simd_quatf(angle: h.angle, axis: [0, 1, 0])
                }
            }
        } update: { _ in
            show(car, color)
        }
        .accessibilityElement()
        .accessibilityLabel("\(car.name), \(car.specialty)")
    }

    /// Swaps the model when the car or colour changes.
    private func show(_ c: CarBuild, _ hex: String) {
        let key = c.id + hex
        guard holder.shown != key else { return }
        holder.shown = key
        holder.car?.removeFromParent()
        let e = CarModel.make(c.body, color: hex, ghost: false)
        // centre it on the podium whatever its size
        let b = e.visualBounds(relativeTo: e)
        e.position = [-b.center.x, 0, -b.center.z]
        holder.pivot.addChild(e)
        holder.car = e
    }
}
