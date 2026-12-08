import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif

/// A top-down map of a course: the road as a thick ribbon, gates as dots, a flag at the start, and
/// higher parts of the road drawn brighter so climbs and drops show.
struct TrackMap: View {
    let track: Track

    var body: some View {
        Canvas { ctx, size in
            let T = track, b = T.bounds
            let w = b.maxX - b.minX, d = b.maxZ - b.minZ
            let s = min(size.width / w, size.height / d) * 0.9
            let ox = (size.width - w * s) / 2, oz = (size.height - d * s) / 2
            func pt(_ i: Int) -> CGPoint { CGPoint(x: ox + (Double(T.px[i]) - b.minX) * s, y: oz + (Double(T.pz[i]) - b.minZ) * s) }
            let step = max(1, T.N / 600)
            var road = Path()
            var first = true
            for i in stride(from: 0, to: T.N, by: step) {
                if T.flag[i] & TrackFlag.gap != 0 { first = true; continue }
                if first { road.move(to: pt(i)); first = false } else { road.addLine(to: pt(i)) }
            }
            if !T.isSprint && T.flag[0] & TrackFlag.gap == 0 { road.addLine(to: pt(0)) }
            ctx.stroke(road, with: .color(.black.opacity(0.6)), style: StrokeStyle(lineWidth: 11, lineCap: .round, lineJoin: .round))
            ctx.stroke(road, with: .color(Color(hex: "#3a4256")), style: StrokeStyle(lineWidth: 8, lineCap: .round, lineJoin: .round))
            // height: brighter segments where the road is high
            let lo = T.minY, hi = max(T.minY + 1, T.maxY)
            for i in stride(from: 0, to: T.N - step, by: step) where T.flag[i] & TrackFlag.gap == 0 && T.flag[i + step] & TrackFlag.gap == 0 {
                let k = (Double(T.py[i]) - lo) / (hi - lo)
                var seg = Path(); seg.move(to: pt(i)); seg.addLine(to: pt(i + step))
                ctx.stroke(seg, with: .color(Color.white.opacity(0.25 + 0.6 * k)), style: StrokeStyle(lineWidth: 3, lineCap: .round))
            }
            for g in T.cps {
                let p = pt(g)
                ctx.fill(Path(ellipseIn: CGRect(x: p.x - 4, y: p.y - 4, width: 8, height: 8)), with: .color(Theme.accent))
            }
            let p0 = pt(0)
            ctx.fill(Path(ellipseIn: CGRect(x: p0.x - 7, y: p0.y - 7, width: 14, height: 14)), with: .color(Theme.good))
            if let e = T.sprintEnd {
                let pe = pt(e)
                ctx.fill(Path(ellipseIn: CGRect(x: pe.x - 7, y: pe.y - 7, width: 14, height: 14)), with: .color(.white))
            }
        }
        .accessibilityElement()
        .accessibilityLabel("Map of \(track.def.name): \(track.cps.count) gates")
    }
}

/// Confetti falling from the top of the screen, for medals and new bests.
struct Confetti: View {
    @State private var start = Date()
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private let colours: [Color] = [Theme.accent, Theme.good, Theme.sky, .pink, .orange, .white]

    var body: some View {
        // Reduce Motion: no falling confetti (the result screen celebrates in words and colour)
        if !reduceMotion { falling }
    }

    private var falling: some View {
        TimelineView(.animation) { tl in
            Canvas { ctx, size in
                let t = tl.date.timeIntervalSince(start)
                guard t < 4.5 else { return }
                for k in 0..<90 {
                    let seed = Double(k) * 12.9898
                    let x0 = (sin(seed) * 43758.5453).truncatingRemainder(dividingBy: 1)
                    let delay = abs((cos(seed) * 9631.3).truncatingRemainder(dividingBy: 1)) * 0.8
                    let tt = t - delay
                    guard tt > 0 else { continue }
                    let x = (abs(x0) * size.width) + sin(tt * 3 + seed) * 22
                    let y = -20 + tt * (160 + Double(k % 7) * 25) + tt * tt * 30
                    guard y < size.height + 20 else { continue }
                    var c = ctx
                    c.translateBy(x: x, y: y)
                    c.rotate(by: .radians(tt * (2 + Double(k % 5)) + seed))
                    c.fill(Path(CGRect(x: -5, y: -3, width: 10, height: 6)), with: .color(colours[k % colours.count].opacity(min(1, (4.5 - t) / 1.2))))
                }
            }
        }
        .allowsHitTesting(false)
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}
