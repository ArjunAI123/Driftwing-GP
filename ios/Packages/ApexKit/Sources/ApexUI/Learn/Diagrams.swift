import SwiftUI

/// Small looping animations on a lesson's first card that show the idea moving: a car timing a
/// distance, a ball's parabola, a car on a circle with its inward pull, forces on a block, energy
/// swapping between height and speed, colliding carts, a wave, a balance scale, an orbit, a graph.
enum DiagramKind {
    case speed, graph, parabola, circle, forces, energy, collision, wave, balance, orbit, fraction

    static func forConcept(_ c: String) -> DiagramKind? {
        switch c {
        case "speed", "units", "averages", "measurement", "alg-expressions", "alg-functions", "alg-direct-variation",
             "alg-rate-tables", "alg-system-word", "alg-systems-graph", "pa-time-of-flight", "pi-reaction":
            return .speed
        case "graphs", "acceleration", "alg-slope", "alg-line-equations", "pa-kinematics", "alg-exponential":
            return .graph
        case "projectile", "gravity", "pa-projectile", "pa-launch-components", "pa-max-height", "pa-range",
             "alg-quadratic-graphs", "alg-quadratic-solve", "mass-weight":
            return .parabola
        case "circular", "friction", "pa-centripetal", "pa-angular", "pa-gforce", "pa-banking", "pa-max-corner",
             "pa-vectors", "pi-centre-mass", "pi-gears":
            return .circle
        case "forces-basics", "balanced-forces", "pi-newton", "pa-net-force", "air-resistance", "pa-terminal",
             "pi-moments", "pi-pressure", "pa-friction-coeff", "pi-braking", "stopping":
            return .forces
        case "energy", "energy-stores", "energy-conservation", "pi-kinetic", "pi-potential", "pi-energy-conservation",
             "pi-efficiency", "pa-inclines", "pi-power":
            return .energy
        case "pi-momentum", "pi-momentum-conservation", "pi-collisions", "pi-crumple", "percent":
            return .collision
        case "pi-waves", "pi-wave-speed", "pi-sound", "pi-doppler":
            return .wave
        case "alg-equations", "alg-substitution", "alg-elimination", "alg-inequalities", "alg-factoring",
             "alg-polynomials", "alg-exponents", "alg-scientific", "alg-roots":
            return .balance
        case "pa-gravitation", "pa-g-planets", "pa-escape", "pa-orbits":
            return .orbit
        case "fractions":
            return .fraction
        default:
            return nil
        }
    }
}

struct ConceptDiagram: View {
    let kind: DiagramKind
    var tint: [Color]
    var height: CGFloat = 120
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30, paused: reduceMotion)) { tl in
            Canvas { ctx, size in
                let t = reduceMotion ? 1.2 : tl.date.timeIntervalSinceReferenceDate
                draw(&ctx, size, t)
            }
        }
        .frame(height: height)
        .background(.black.opacity(0.22), in: RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(.white.opacity(0.08), lineWidth: 1))
        .accessibilityHidden(true)
    }

    private var a: Color { tint.first ?? Theme.accent }
    private var b: Color { tint.count > 1 ? tint[1] : Theme.sky }

    private func line(_ ctx: inout GraphicsContext, _ p: [CGPoint], _ c: Color, _ w: CGFloat = 3, dash: [CGFloat] = []) {
        var path = Path(); path.addLines(p)
        ctx.stroke(path, with: .color(c), style: StrokeStyle(lineWidth: w, lineCap: .round, lineJoin: .round, dash: dash))
    }
    private func dot(_ ctx: inout GraphicsContext, _ p: CGPoint, _ r: CGFloat, _ c: Color) {
        ctx.fill(Path(ellipseIn: CGRect(x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r)), with: .color(c))
    }
    private func arrow(_ ctx: inout GraphicsContext, from p: CGPoint, to q: CGPoint, _ c: Color) {
        line(&ctx, [p, q], c, 4)
        let ang = atan2(q.y - p.y, q.x - p.x), h: CGFloat = 10
        line(&ctx, [CGPoint(x: q.x - h * cos(ang - 0.5), y: q.y - h * sin(ang - 0.5)), q,
                    CGPoint(x: q.x - h * cos(ang + 0.5), y: q.y - h * sin(ang + 0.5))], c, 4)
    }
    private func label(_ ctx: inout GraphicsContext, _ s: String, _ p: CGPoint, _ c: Color = .white) {
        ctx.draw(Text(s).font(.system(size: 13, weight: .heavy, design: .rounded)).foregroundColor(c), at: p)
    }
    private func car(_ ctx: inout GraphicsContext, _ p: CGPoint, _ c: Color) {
        ctx.fill(Path(roundedRect: CGRect(x: p.x - 14, y: p.y - 7, width: 28, height: 10), cornerRadius: 3), with: .color(c))
        dot(&ctx, CGPoint(x: p.x - 8, y: p.y + 4), 4, .black); dot(&ctx, CGPoint(x: p.x + 8, y: p.y + 4), 4, .black)
    }

    private func draw(_ ctx: inout GraphicsContext, _ s: CGSize, _ t: Double) {
        let w = s.width, h = s.height
        switch kind {
        case .speed:
            // a car crosses evenly spaced marks while a clock counts: distance ÷ time
            let f = (t.truncatingRemainder(dividingBy: 4)) / 4
            let y = h * 0.62
            line(&ctx, [CGPoint(x: 20, y: y + 10), CGPoint(x: w - 20, y: y + 10)], .white.opacity(0.4), 2)
            for k in 0...5 {
                let x = 20 + CGFloat(k) * (w - 40) / 5
                line(&ctx, [CGPoint(x: x, y: y + 4), CGPoint(x: x, y: y + 16)], .white.opacity(0.5), 2)
                label(&ctx, "\(k * 20) m", CGPoint(x: x, y: y + 28), .white.opacity(0.6))
            }
            car(&ctx, CGPoint(x: 20 + CGFloat(f) * (w - 40), y: y), a)
            label(&ctx, String(format: "t = %.1f s   d = %.0f m", f * 5, f * 100), CGPoint(x: w / 2, y: 20), b)
        case .graph:
            // a speed–time line drawing itself; the slope is the acceleration
            let f = min(1, (t.truncatingRemainder(dividingBy: 4)) / 3)
            let o = CGPoint(x: 34, y: h - 18)
            line(&ctx, [CGPoint(x: o.x, y: 10), o, CGPoint(x: w - 16, y: o.y)], .white.opacity(0.5), 2)
            label(&ctx, "v", CGPoint(x: 22, y: 16), .white.opacity(0.7)); label(&ctx, "t", CGPoint(x: w - 12, y: o.y - 10), .white.opacity(0.7))
            var pts: [CGPoint] = []
            for k in 0...40 where Double(k) / 40 <= f {
                let x = Double(k) / 40
                pts.append(CGPoint(x: o.x + CGFloat(x) * (w - 60), y: o.y - CGFloat(1 - exp(-2.6 * x)) * (h - 36)))
            }
            if pts.count > 1 { line(&ctx, pts, a, 4) }
            if let p = pts.last { dot(&ctx, p, 6, b) }
        case .parabola:
            // across steadily, down faster and faster
            let f = (t.truncatingRemainder(dividingBy: 2.6)) / 2.2
            let x0: CGFloat = 26, y0: CGFloat = 24
            var pts: [CGPoint] = []
            for k in 0...40 { let u = CGFloat(k) / 40; pts.append(CGPoint(x: x0 + u * (w - 60), y: y0 + u * u * (h - 40))) }
            line(&ctx, pts, .white.opacity(0.25), 2, dash: [4, 6])
            let u = CGFloat(min(1, f))
            let p = CGPoint(x: x0 + u * (w - 60), y: y0 + u * u * (h - 40))
            arrow(&ctx, from: p, to: CGPoint(x: p.x + 34, y: p.y), b)
            arrow(&ctx, from: p, to: CGPoint(x: p.x, y: p.y + 14 + 26 * u), a)
            dot(&ctx, p, 8, .white)
        case .circle:
            // a car going round; the arrow always points to the centre
            let c = CGPoint(x: w / 2, y: h / 2), r = min(w, h) * 0.36
            ctx.stroke(Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r)), with: .color(.white.opacity(0.3)), style: StrokeStyle(lineWidth: 2, dash: [4, 6]))
            dot(&ctx, c, 4, .white.opacity(0.6))
            let ang = t * 1.4
            let p = CGPoint(x: c.x + r * cos(ang), y: c.y + r * sin(ang))
            arrow(&ctx, from: p, to: CGPoint(x: p.x + (c.x - p.x) * 0.55, y: p.y + (c.y - p.y) * 0.55), a)
            arrow(&ctx, from: p, to: CGPoint(x: p.x - 30 * sin(ang), y: p.y + 30 * cos(ang)), b)
            dot(&ctx, p, 9, .white)
            label(&ctx, "v²/r", CGPoint(x: w - 40, y: 18), a)
        case .forces:
            // two arrows tug a block; the bigger one wins and the block moves
            let push = 1.0 + 0.6 * sin(t * 1.3), drag = 1.0
            let net = push - drag
            let x = w / 2 + CGFloat(net) * 60, y = h / 2
            ctx.fill(Path(roundedRect: CGRect(x: x - 26, y: y - 20, width: 52, height: 40), cornerRadius: 6), with: .color(.white.opacity(0.85)))
            arrow(&ctx, from: CGPoint(x: x + 28, y: y), to: CGPoint(x: x + 28 + CGFloat(push) * 46, y: y), a)
            arrow(&ctx, from: CGPoint(x: x - 28, y: y), to: CGPoint(x: x - 28 - CGFloat(drag) * 46, y: y), b)
            label(&ctx, net > 0.05 ? "speeds up" : net < -0.05 ? "slows down" : "balanced", CGPoint(x: w / 2, y: 16), net > 0.05 ? a : net < -0.05 ? b : .white)
        case .energy:
            // a ball rolls down a slope while the height bar empties into the speed bar
            let f = 0.5 - 0.5 * cos(t * 1.1)
            let p0 = CGPoint(x: 24, y: 22), p1 = CGPoint(x: w * 0.62, y: h - 16)
            line(&ctx, [p0, p1, CGPoint(x: w * 0.68, y: h - 16)], .white.opacity(0.4), 3)
            let p = CGPoint(x: p0.x + (p1.x - p0.x) * CGFloat(f), y: p0.y + (p1.y - p0.y) * CGFloat(f) - 9)
            dot(&ctx, p, 9, .white)
            let bx = w * 0.76, bh = h - 40
            ctx.fill(Path(CGRect(x: bx, y: 24 + bh * CGFloat(f), width: 20, height: bh * CGFloat(1 - f))), with: .color(b))
            ctx.fill(Path(CGRect(x: bx + 32, y: 24 + bh * CGFloat(1 - f), width: 20, height: bh * CGFloat(f))), with: .color(a))
            label(&ctx, "height", CGPoint(x: bx + 10, y: 12), b); label(&ctx, "speed", CGPoint(x: bx + 42, y: 12), a)
        case .collision:
            // a moving cart hits a still one and they move off together: momentum shared
            let f = (t.truncatingRemainder(dividingBy: 3)) / 3, y = h * 0.6
            let hit = 0.45
            let xa = f < hit ? 20 + (w * 0.5 - 50) * CGFloat(f / hit) : w * 0.5 - 30 + (w * 0.3) * CGFloat((f - hit) / (1 - hit)) * 0.5
            let xb = f < hit ? w * 0.5 + 4 : xa + 34
            car(&ctx, CGPoint(x: xa, y: y), a); car(&ctx, CGPoint(x: xb, y: y), b)
            line(&ctx, [CGPoint(x: 10, y: y + 12), CGPoint(x: w - 10, y: y + 12)], .white.opacity(0.4), 2)
            label(&ctx, f < hit ? "p = m × v" : "same total momentum", CGPoint(x: w / 2, y: 18))
        case .wave:
            // a travelling wave; the dot on it only bobs up and down
            var pts: [CGPoint] = []
            for k in 0...60 { let x = CGFloat(k) / 60 * (w - 20) + 10; pts.append(CGPoint(x: x, y: h / 2 + 26 * sin(Double(x) / 24 - t * 3))) }
            line(&ctx, pts, a, 3)
            let x: CGFloat = w * 0.5
            dot(&ctx, CGPoint(x: x, y: h / 2 + 26 * sin(Double(x) / 24 - t * 3)), 7, .white)
            label(&ctx, "λ", CGPoint(x: w * 0.25, y: 14), b)
        case .balance:
            // a balance that tips and settles: do the same to both sides
            let tilt = 0.18 * sin(t * 1.2)
            let c = CGPoint(x: w / 2, y: h * 0.45), L = w * 0.32
            line(&ctx, [CGPoint(x: c.x, y: c.y), CGPoint(x: c.x - 16, y: h - 12), CGPoint(x: c.x + 16, y: h - 12), CGPoint(x: c.x, y: c.y)], .white.opacity(0.5), 3)
            let l = CGPoint(x: c.x - L * cos(tilt), y: c.y - L * sin(tilt)), r = CGPoint(x: c.x + L * cos(tilt), y: c.y + L * sin(tilt))
            line(&ctx, [l, r], .white, 4)
            ctx.fill(Path(roundedRect: CGRect(x: l.x - 22, y: l.y - 26, width: 44, height: 22), cornerRadius: 5), with: .color(a))
            ctx.fill(Path(roundedRect: CGRect(x: r.x - 22, y: r.y - 26, width: 44, height: 22), cornerRadius: 5), with: .color(b))
            label(&ctx, "3x + 4", CGPoint(x: l.x, y: l.y - 15), .black); label(&ctx, "25", CGPoint(x: r.x, y: r.y - 15), .black)
        case .orbit:
            // a moon falling around a planet, pulled towards the centre
            let c = CGPoint(x: w / 2, y: h / 2)
            dot(&ctx, c, 20, b)
            let rx = w * 0.36, ry = h * 0.36, ang = t * 0.9
            ctx.stroke(Path(ellipseIn: CGRect(x: c.x - rx, y: c.y - ry, width: 2 * rx, height: 2 * ry)), with: .color(.white.opacity(0.25)), style: StrokeStyle(lineWidth: 2, dash: [4, 6]))
            let p = CGPoint(x: c.x + rx * cos(ang), y: c.y + ry * sin(ang))
            arrow(&ctx, from: p, to: CGPoint(x: p.x + (c.x - p.x) * 0.4, y: p.y + (c.y - p.y) * 0.4), a)
            dot(&ctx, p, 7, .white)
        case .fraction:
            // a car laps a round track; the slice it has covered fills in, with the fraction and angle
            let c = CGPoint(x: w * 0.32, y: h / 2), r = min(h * 0.38, w * 0.22)
            let stops = [0.25, 0.5, 0.75, 1.0], k = Int(t / 2.2) % stops.count
            let phase = min(1, (t.truncatingRemainder(dividingBy: 2.2)) / 1.4)
            let target = stops[k], from = k == 0 ? 0 : stops[k - 1]
            let f = from + (target - from) * (1 - pow(1 - phase, 3))
            var slice = Path(); slice.move(to: c)
            slice.addArc(center: c, radius: r, startAngle: .degrees(-90), endAngle: .degrees(-90 + 360 * f), clockwise: false)
            slice.closeSubpath()
            ctx.fill(slice, with: .color(a.opacity(0.45)))
            ctx.stroke(Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r)), with: .color(.white.opacity(0.6)), lineWidth: 3)
            for q in 0..<4 {
                let ang = Double(q) * .pi / 2 - .pi / 2
                line(&ctx, [CGPoint(x: c.x + (r - 6) * cos(ang), y: c.y + (r - 6) * sin(ang)), CGPoint(x: c.x + (r + 6) * cos(ang), y: c.y + (r + 6) * sin(ang))], .white.opacity(0.6), 2)
            }
            let ang = -Double.pi / 2 + 2 * .pi * f
            dot(&ctx, CGPoint(x: c.x + r * cos(ang), y: c.y + r * sin(ang)), 7, b)
            let names = ["1/4 lap", "1/2 lap", "3/4 lap", "1 lap"], degs = ["90°", "180°", "270°", "360°"]
            let shown = phase >= 1 ? k : max(0, k - 1)
            if phase >= 1 || k > 0 {
                label(&ctx, names[shown], CGPoint(x: w * 0.72, y: h * 0.38), a)
                label(&ctx, "= " + degs[shown], CGPoint(x: w * 0.72, y: h * 0.62))
            }
        }
    }
}
