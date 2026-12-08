import SwiftUI
import RealityKit
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// Keeps the per-frame subscription and scene alive for the life of the view.
@MainActor
final class SceneHolder: ObservableObject {
    var scene: RaceScene?
    var subscription: EventSubscription?
    var motion: MotionSource?
    let sound = RaceSound()
    deinit { subscription?.cancel() }
}

/// The 3D race with its HUD and controls. Used for lesson activities and races alike.
public struct RaceView: View {
    @Bindable var controller: RaceController
    let carBuild: CarBuild
    let color: String
    var onPause: () -> Void
    @StateObject private var holder = SceneHolder()
    @FocusState private var keyFocus: Bool

    public init(controller: RaceController, car: CarBuild, color: String, onPause: @escaping () -> Void) {
        self.controller = controller; self.carBuild = car; self.color = color; self.onPause = onPause
    }

    public var body: some View {
        ZStack {
            RealityView { content in
                let scene = RaceScene(track: controller.track, car: carBuild, color: color, ghost: controller.ghost)
                holder.scene = scene
                content.add(scene.root)
                #if os(iOS)
                content.camera = .virtual
                #endif
                let rc = controller, h = holder
                holder.subscription = content.subscribe(to: SceneEvents.Update.self) { event in
                    MainActor.assumeIsolated {
                        let dt = event.deltaTime
                        rc.advance(dt)
                        h.sound.update(speed: rc.cur.speed, gas: true, boosting: rc.boosting, racing: rc.phase == .racing)
                        for e in rc.takeEvents() {
                            h.sound.play(e, tier: rc.cur.driftTier)
                            switch e {
                            case .checkpoint, .lap, .ring: Haptics.tap()
                            case .land, .wall, .lava, .water: Haptics.tap(true)
                            default: break
                            }
                        }
                        h.scene?.update(rc, dt: dt)
                    }
                }
            }
            .ignoresSafeArea()
            .accessibilityHidden(true)
            HUDView(controller: controller, onPause: onPause)
        }
        // a hardware keyboard steers too: ← → or A D, Esc pauses
        .focusable()
        .focusEffectDisabled()
        .focused($keyFocus)
        .onKeyPress(phases: [.down, .repeat, .up]) { press in
            let down = press.phase != .up
            switch press.key {
            case .leftArrow: controller.controls.keyLeft = down
            case .rightArrow: controller.controls.keyRight = down
            case .escape: if press.phase == .down { onPause() }
            default:
                switch press.characters.lowercased() {
                case "a": controller.controls.keyLeft = down
                case "d": controller.controls.keyRight = down
                default: return .ignored
                }
            }
            return .handled
        }
        .onAppear {
            keyFocus = true
            holder.sound.start()
            if controller.settings.mode == .tilt {
                let m = MotionSource(settings: controller.settings), rc = controller
                m.onSteer = { [weak rc] v in rc?.controls.tilt = v }
                m.start(); holder.motion = m
                controller.onRecenter = { [weak m] in m?.recalibrate(); Haptics.tap() }
            }
        }
        .onDisappear { holder.motion?.stop(); holder.sound.stop(); holder.subscription?.cancel() }
    }
}

/// Pause, clock, goal and speed on top; countdown and messages in the middle. No driving buttons.
struct HUDView: View {
    @Bindable var controller: RaceController
    var onPause: () -> Void

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .top) {
                Button(action: onPause) {
                    Image(systemName: "pause.fill").font(.title2).padding(12).hudPanel(Circle())
                }
                .accessibilityLabel("Pause").accessibilityIdentifier("race.pause")
                VStack(alignment: .leading, spacing: 2) {
                    Text(String(format: "%.2f s", controller.time)).font(.system(.title2, design: .rounded).weight(.heavy)).monospacedDigit()
                        .accessibilityIdentifier("race.time")
                    if !controller.gateText.isEmpty { Text(controller.gateText).font(.caption.weight(.semibold)) }
                    if let g = controller.ghostGap {
                        Label(GhostGapText.short(g), systemImage: "car.side.fill")
                            .font(.subheadline.weight(.heavy)).monospacedDigit()
                            .foregroundStyle(g <= 0 ? Theme.good : Theme.bad)
                            .accessibilityLabel(GhostGapText.spoken(g))
                            .accessibilityIdentifier("race.ghostGap")
                            .transition(.opacity)
                    }
                }
                .padding(.horizontal, 12).padding(.vertical, 8).hudPanel(RoundedRectangle(cornerRadius: 14))
                Spacer()
                VStack(spacing: 6) {
                    if !controller.hint.isEmpty {
                        Text(controller.hint).font(.headline).multilineTextAlignment(.center)
                            .padding(.horizontal, 14).padding(.vertical, 8).hudPanel(Capsule())
                            .accessibilityIdentifier("race.hint")
                    }
                    if controller.activity == nil {
                        // how far through the race: a flag at the end of a thin bar
                        HStack(spacing: 6) {
                            GeometryReader { g in
                                ZStack(alignment: .leading) {
                                    Capsule().fill(.white.opacity(0.25))
                                    Capsule().fill(Theme.accent).frame(width: max(6, g.size.width * controller.progress))
                                }
                            }
                            .frame(width: 180, height: 6)
                            Image(systemName: "flag.checkered").font(.caption)
                        }
                        .padding(.horizontal, 10).padding(.vertical, 6).hudPanel(Capsule())
                        .accessibilityElement().accessibilityLabel("Race progress").accessibilityValue("\(Int(controller.progress * 100)) percent")
                    }
                }
                Spacer()
                HStack(spacing: 10) {
                SpeedGauge(fraction: min(1, controller.speed / (Autopilot.cruise * 1.25)), boosting: controller.boosting)
                    .frame(width: 46, height: 46)
                VStack(alignment: .trailing, spacing: 6) {
                    Text(controller.speedText).font(.system(.title, design: .rounded).weight(.heavy)).monospacedDigit()
                        .minimumScaleFactor(0.7).lineLimit(1)
                    // speed bar: full at the cruise speed, orange while boosting
                    GeometryReader { g in
                        ZStack(alignment: .leading) {
                            Capsule().fill(.white.opacity(0.2))
                            Capsule().fill(controller.boosting ? Color.orange : Theme.accent)
                                .frame(width: g.size.width * min(1, controller.speed / (Autopilot.cruise * 1.25)))
                        }
                    }
                    .frame(height: 6)
                }
                }
                .frame(width: 220)
                .padding(.horizontal, 12).padding(.vertical, 8).hudPanel(RoundedRectangle(cornerRadius: 14))
                .accessibilityElement(children: .combine).accessibilityLabel("Speed \(controller.speedText)")
            }
            .foregroundStyle(.white)
            .padding()
            Spacer()
            if controller.phase == .countdown {
                let k = controller.countdown > 1.1 ? 0 : controller.countdown > 0.5 ? 1 : 2
                // start lights: red, yellow, then green
                HStack(spacing: 14) {
                    ForEach(0..<3, id: \.self) { i in
                        Circle().fill(i == k ? [Color.red, .yellow, Theme.good][i] : .black.opacity(0.5))
                            .frame(width: 34, height: 34).overlay(Circle().stroke(.white.opacity(0.6), lineWidth: 2))
                    }
                }
                .padding(10).hudPanel(Capsule())
                Text(["Ready", "Set", "Go!"][k])
                    .font(.system(size: 64, weight: .black, design: .rounded)).foregroundStyle(.white).shadow(radius: 8)
                Text(controller.settings.mode == .tilt ? "Tilt to steer. The car does the rest." : "Hold the left or right side of the screen to steer.")
                    .font(.headline).foregroundStyle(.white).shadow(radius: 6)
                    .accessibilityIdentifier("race.howto")
            } else if let t = controller.toast {
                Text(t).font(.title2.weight(.heavy)).foregroundStyle(.yellow)
                    .padding(.horizontal, 18).padding(.vertical, 8).hudPanel(Capsule())
                    .transition(.opacity)
            }
            Spacer()
            Spacer()
        }
        .background { if controller.boosting { SpeedLines().allowsHitTesting(false).transition(.opacity) } }
        .background { if controller.settings.mode == .touch { TouchSteering(controller: controller) } }
    }
}

/// A small dial: an arc that fills with speed and a needle, orange while boosting.
struct SpeedGauge: View {
    let fraction: Double
    let boosting: Bool
    var body: some View {
        Canvas { ctx, size in
            let c = CGPoint(x: size.width / 2, y: size.height / 2), r = min(size.width, size.height) / 2 - 4
            let start = Angle.degrees(135), sweep = 270.0
            var track = Path(); track.addArc(center: c, radius: r, startAngle: start, endAngle: .degrees(135 + sweep), clockwise: false)
            ctx.stroke(track, with: .color(.white.opacity(0.2)), style: StrokeStyle(lineWidth: 5, lineCap: .round))
            let f = max(0.001, min(1, fraction))
            var fill = Path(); fill.addArc(center: c, radius: r, startAngle: start, endAngle: .degrees(135 + sweep * f), clockwise: false)
            ctx.stroke(fill, with: .color(boosting ? .orange : Theme.accent), style: StrokeStyle(lineWidth: 5, lineCap: .round))
            let a = (135 + sweep * f) * .pi / 180
            var needle = Path(); needle.move(to: c); needle.addLine(to: CGPoint(x: c.x + cos(a) * (r - 7), y: c.y + sin(a) * (r - 7)))
            ctx.stroke(needle, with: .color(.white), style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
            ctx.fill(Path(ellipseIn: CGRect(x: c.x - 3.5, y: c.y - 3.5, width: 7, height: 7)), with: .color(.white))
        }
        .accessibilityHidden(true)
    }
}

extension View {
    /// The race HUD's panels: dark glass with a faint light edge, readable over any scenery.
    func hudPanel<S: InsettableShape>(_ shape: S) -> some View {
        background(LinearGradient(colors: [Color(hex: "#1b2238").opacity(0.75), Color.black.opacity(0.55)], startPoint: .top, endPoint: .bottom), in: shape)
            .overlay(shape.strokeBorder(.white.opacity(0.14), lineWidth: 1))
            .shadow(color: .black.opacity(0.25), radius: 6, y: 2)
    }
}

/// Streaks rushing out from the middle of the screen while boosting (the web game's boost blur).
struct SpeedLines: View {
    var body: some View {
        TimelineView(.animation) { tl in
            Canvas { ctx, size in
                let t = tl.date.timeIntervalSinceReferenceDate
                let c = CGPoint(x: size.width / 2, y: size.height * 0.55), r = max(size.width, size.height) * 0.75
                for k in 0..<36 {
                    let a = Double(k) / 36 * 2 * .pi + sin(Double(k) * 7.1) * 0.08
                    let phase = (t * 2.2 + Double(k) * 0.37).truncatingRemainder(dividingBy: 1)
                    let r0 = r * (0.45 + 0.4 * phase), r1 = r0 + r * 0.18
                    var p = Path()
                    p.move(to: CGPoint(x: c.x + cos(a) * r0, y: c.y + sin(a) * r0))
                    p.addLine(to: CGPoint(x: c.x + cos(a) * r1, y: c.y + sin(a) * r1))
                    ctx.stroke(p, with: .color(.white.opacity(0.35 * (1 - phase))), lineWidth: 2)
                }
            }
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}

/// Touch fallback (no motion sensor, or chosen in Settings): hold anywhere on the left or right
/// half of the screen to steer. No buttons are drawn; the halves are the controls.
struct TouchSteering: View {
    @Bindable var controller: RaceController

    var body: some View {
        HStack(spacing: 0) {
            zone(on: $controller.controls.left, label: "Steer left", id: "control.left")
            zone(on: $controller.controls.right, label: "Steer right", id: "control.right")
        }
        .ignoresSafeArea()
    }

    private func zone(on: Binding<Bool>, label: String, id: String) -> some View {
        Color.white.opacity(on.wrappedValue ? 0.06 : 0.001)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0).onChanged { _ in on.wrappedValue = true }.onEnded { _ in on.wrappedValue = false })
            .accessibilityElement()
            .accessibilityLabel(label)
            .accessibilityAddTraits(.isButton)
            .accessibilityIdentifier(id)
            .accessibilityAction { on.wrappedValue.toggle() }
    }
}

/// Words for the gap to your ghost: "−0.42 s" on screen, "0.42 seconds ahead of your best" spoken.
enum GhostGapText {
    static func short(_ g: Double) -> String { (g <= 0 ? "−" : "+") + String(format: "%.2f s", abs(g)) }
    static func spoken(_ g: Double) -> String {
        String(format: "%.2f seconds %@ your best", abs(g), g <= 0 ? "ahead of" : "behind")
    }
}
