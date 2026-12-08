import SwiftUI
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The Lab's experiment bench: pick an experiment, set the numbers, predict, run, compare.
struct ExperimentsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.verticalSizeClass) private var vClass
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @StateObject private var kind = Local(Experiment.Kind.jump)
    @StateObject private var values = Local(Experiment.of(.jump).startValues)
    @StateObject private var guess = Local("")
    @StateObject private var yesNo = Local<Bool?>(nil)
    @StateObject private var run = Local<ExperimentRun?>(nil)
    @StateObject private var started = Local(Date())
    @StateObject private var finished = Local(false)
    @StateObject private var outcome = Local<Outcome?>(nil)
    /// The guess the run on stage was made with: editing the guess afterwards clears the run, but
    /// the change notice for the last digit typed can arrive just after "Run it" and must not.
    @StateObject private var ranWith = Local("")
    /// The last finished run and the numbers it used: drawn faintly under a run with different
    /// numbers, so a Moon jump and an Earth jump can be compared on one ruler.
    @StateObject private var last = Local<Ghost?>(nil)
    /// The finished run before `last` that used other numbers (so the Moon jump stays as the ghost
    /// once the Earth jump has finished).
    @StateObject private var earlier = Local<Ghost?>(nil)
    /// The Challenge's version: one experiment (a ledge jump on the Moon), a coaching line, and a
    /// Next button once it has run.
    var challenge = false

    init(challenge: Bool = false) {
        self.challenge = challenge
        if challenge {
            var v = Experiment.of(.jump).startValues
            v["g"] = 1.6
            _values = StateObject(wrappedValue: Local(v))
        }
    }

    struct Outcome { let text: String; let verdict: Experiment.Verdict; let xp: Int }
    struct Ghost { let run: ExperimentRun; let env: [String: Double] }

    /// The earlier run to draw behind this one, when its numbers differ, and what was different.
    private var ghost: (run: ExperimentRun, label: String)? {
        func diff(_ g: Ghost) -> [Explorer.Input] {
            exp.inputs.filter { abs((g.env[$0.symbol] ?? $0.start) - (values.value[$0.symbol] ?? $0.start)) > $0.step / 2 }
        }
        guard let g = [last.value, earlier.value].compactMap({ $0 }).first(where: { !diff($0).isEmpty }) else { return nil }
        let diff = diff(g)
        return (g.run, diff.map { "\($0.symbol) = \(Expr.format(g.env[$0.symbol] ?? $0.start))" }.joined(separator: ", "))
    }
    private var gravity: Double { values.value["g"] ?? 9.8 }

    private var exp: Experiment { Experiment.of(kind.value) }
    private var prediction: Double? { parseNumber(guess.value) }
    private var canRun: Bool { exp.isYesNo ? yesNo.value != nil : (prediction ?? -1) >= 0 }
    /// Long runs play faster so none takes more than about five seconds.
    private var playback: Double { max(1, ((run.value?.duration ?? 0) / 5).rounded(.up)) }

    var body: some View {
        let wide = vClass == .compact
        VStack(spacing: 12) {
            HStack {
                Button { model.path.removeLast() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Close").accessibilityIdentifier("experiments.close")
                Text(challenge ? (gravity < 2 ? "Jump on the Moon" : "Moon vs Earth") : "Experiments").titleFont(24).lineLimit(1).fixedSize()
                Spacer(minLength: 8)
                if challenge {
                    ChallengeProgress(current: 2).frame(maxWidth: 300)
                } else {
                ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                ForEach(Experiment.all) { x in
                    Button { choose(x.kind) } label: {
                        Label(x.title, systemImage: x.icon).font(.subheadline.weight(.heavy)).fixedSize()
                            .padding(.horizontal, 10).padding(.vertical, 7)
                            .background(kind.value == x.kind ? Theme.accent : Theme.cardHi, in: Capsule())
                            .foregroundStyle(kind.value == x.kind ? .black : .white)
                    }
                    .buttonStyle(PressableStyle())
                    .accessibilityAddTraits(kind.value == x.kind ? .isSelected : [])
                    .accessibilityIdentifier("experiments.pick.\(x.id)")
                }
                }
                }
                .fixedSize(horizontal: false, vertical: true)
                }
            }
            if wide {
                HStack(alignment: .top, spacing: 16) { stage.frame(maxWidth: .infinity); scrollingPanel.frame(width: 330) }
            } else {
                VStack(spacing: 14) { stage.frame(height: 300); scrollingPanel }
            }
        }
        .padding(16)
        .background(AppBackdrop()).foregroundStyle(.white)
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    // MARK: controls

    /// The panel scrolls to the result when a run finishes.
    private var scrollingPanel: some View {
        VStack(spacing: 0) {
            ScrollViewReader { proxy in
                ScrollView { panel }
                    .onChange(of: outcome.value != nil) { _, has in if has { withAnimation { proxy.scrollTo("result", anchor: .bottom) } } }
            }
            // always in view, whatever the panel is scrolled to
            runButton
        }
        .background(Theme.card.opacity(0.9), in: RoundedRectangle(cornerRadius: 18))
    }

    private var panel: some View {
        VStack(alignment: .leading, spacing: 8) {
            if challenge { coach }
            // the Challenge asks for the prediction first; the sliders are for trying Earth afterwards
            if challenge { predictionBlock; sliders } else { sliders; predictionBlock }
            if let o = outcome.value { result(o) }
        }
        .padding(14)
    }

    /// The Challenge's coaching line, which moves from the Moon to Earth and then compares them.
    @ViewBuilder private var coach: some View {
        let moon = model.challengeLog.jumps.last { $0.gravity < 2 }
        let earth = model.challengeLog.jumps.last { $0.gravity > 9 }
        let text: String = {
            if outcome.value == nil {
                return gravity < 2 ? "Gravity is set to the Moon. Predict how far the car flies, then run it."
                    : "Gravity is now \(Expr.format(gravity)) m/s². Will it land nearer or farther? Change your guess if you like, then run it."
            }
            if let m = moon, let e = earth, gravity > 9 {
                return "On the Moon it flew \(Expr.format(m.measured)) m; on Earth only \(Expr.format(e.measured)) m. Stronger gravity pulls it down sooner, so it has less time to fly forward."
            }
            return gravity < 2 ? "Now see the same jump on Earth, where gravity is about 6 times stronger." : "Try other numbers, or carry on."
        }()
        VStack(alignment: .leading, spacing: 8) {
            Label(text, systemImage: gravity < 2 ? "moon.stars.fill" : "globe.europe.africa.fill")
                .font(.subheadline.weight(.bold)).foregroundStyle(Theme.accent).fixedSize(horizontal: false, vertical: true)
                .accessibilityIdentifier("experiments.coach")
            if outcome.value != nil && gravity < 2 {
                Button {
                    values.value["g"] = 9.8; reset(keepGuess: true)
                } label: {
                    Label("Try Earth gravity", systemImage: "globe.europe.africa.fill").font(.subheadline.weight(.heavy))
                        .padding(.horizontal, 12).padding(.vertical, 8).background(Theme.sky.opacity(0.22), in: Capsule())
                }
                .foregroundStyle(Theme.sky).accessibilityIdentifier("experiments.earth")
            }
        }
    }

    private var sliders: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(exp.inputs) { inp in
                HStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(inp.name.prefix(1).capitalized + inp.name.dropFirst()).font(.caption.weight(.bold)).foregroundStyle(Theme.dim)
                            .fixedSize(horizontal: false, vertical: true)
                        Text("\(Expr.format(values.value[inp.symbol] ?? inp.start)) \(inp.unit)").font(.subheadline.weight(.heavy).monospacedDigit())
                    }
                    .frame(width: 104, alignment: .leading)
                    Slider(value: Binding(get: { values.value[inp.symbol] ?? inp.start },
                                          set: {
                                              // sliders write back on layout too (e.g. when the keyboard
                                              // hides); only a real change clears the run
                                              let v = ($0 / inp.step).rounded() * inp.step
                                              guard abs(v - (values.value[inp.symbol] ?? inp.start)) > inp.step / 2 else { return }
                                              values.value[inp.symbol] = v; reset()
                                          }),
                           in: inp.range, step: inp.step)
                        .tint(Theme.accent)
                        .accessibilityLabel(inp.name).accessibilityValue("\(Expr.format(values.value[inp.symbol] ?? inp.start)) \(inp.unit)")
                        .accessibilityIdentifier("experiments.slider.\(inp.symbol)")
                }
            }
        }
    }

    @ViewBuilder private var predictionBlock: some View {
            Text(exp.question).font(.headline)
            if exp.isYesNo {
                HStack(spacing: 10) {
                    choice("It makes it", true)
                    choice("It slides off", false)
                }
            } else {
                NumberField(text: $guess.value, unit: exp.predictUnit, submitTitle: "Run it", onSubmit: { if canRun { start() } })
                    .onChange(of: guess.value) { _, g in if run.value != nil && g != ranWith.value { reset(keepGuess: true) } }
            }
    }

    private var runButton: some View {
        HStack(spacing: 10) {
            BigButton(title: run.value == nil ? "Run it" : "Run again", systemImage: "play.fill", id: "experiments.run") { start() }
                .disabled(!canRun)
            if challenge && outcome.value != nil {
                BigButton(title: "Next", systemImage: "arrow.right", color: Theme.good, id: "challenge.next") { model.path.removeLast() }
            }
        }
        .padding([.horizontal, .bottom], 14)
    }

    private func choice(_ label: String, _ v: Bool) -> some View {
        Button { yesNo.value = v; if run.value != nil { reset(keepGuess: true) } } label: {
            Text(label).font(.subheadline.weight(.heavy)).frame(maxWidth: .infinity).padding(.vertical, 10)
                .background(yesNo.value == v ? Theme.sky : Theme.cardHi, in: RoundedRectangle(cornerRadius: 12))
                .foregroundStyle(yesNo.value == v ? .black : .white)
        }
        .buttonStyle(PressableStyle())
        .accessibilityAddTraits(yesNo.value == v ? .isSelected : [])
        .accessibilityIdentifier("experiments.choice.\(v)")
    }

    private func result(_ o: Outcome) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Label(o.verdict == .great ? "Great prediction!" : o.verdict == .close ? "Close!" : "Not this time",
                  systemImage: o.verdict == .great ? "checkmark.seal.fill" : o.verdict == .close ? "scope" : "arrow.uturn.backward.circle.fill")
                .font(.headline).foregroundStyle(o.verdict == .great ? Theme.good : o.verdict == .close ? Theme.accent : Theme.sky)
            Text(o.text).font(.subheadline).fixedSize(horizontal: false, vertical: true)
            if o.xp > 0 { Text("+\(o.xp) XP").font(.caption.weight(.black)).foregroundStyle(.black).padding(.horizontal, 8).padding(.vertical, 3).background(Theme.accent, in: Capsule()) }
            Text(Expr.fill(exp.working, values.value) ?? "").font(.system(.footnote, design: .monospaced).weight(.semibold))
                .fixedSize(horizontal: false, vertical: true).padding(8).frame(maxWidth: .infinity, alignment: .leading)
                .background(.black.opacity(0.25), in: RoundedRectangle(cornerRadius: 10))
            Label(exp.lesson, systemImage: "lightbulb.fill").font(.caption).foregroundStyle(Theme.accent).fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("experiments.result")
        .id("result")
    }

    // MARK: running

    private func choose(_ k: Experiment.Kind) {
        kind.value = k; last.value = nil; earlier.value = nil
        values.value = Experiment.of(k).startValues
        reset()
    }

    private func reset(keepGuess: Bool = false) {
        run.value = nil; finished.value = false; outcome.value = nil
        if !keepGuess { guess.value = ""; yesNo.value = nil }
    }

    private func start() {
        let r = exp.simulate(values.value)
        ranWith.value = guess.value
        run.value = r; finished.value = false; outcome.value = nil
        started.value = Date()
        Feedback.play(.tap)
        let wait = reduceMotion ? 0.1 : r.duration / playback + 0.3
        let token = started.value
        DispatchQueue.main.asyncAfter(deadline: .now() + wait) { if started.value == token && run.value != nil { finish(r) } }
    }

    private func finish(_ r: ExperimentRun) {
        finished.value = true
        let verdict: Experiment.Verdict
        let text: String
        if exp.isYesNo {
            let said = yesNo.value == true, made = r.madeIt == true
            verdict = said == made ? .great : .off
            text = (made ? "It made it round" : "It slid wide") + ". You said it would \(said ? "make it" : "slide off"). "
                + "The fastest it can take this corner is \(Expr.format(r.measured)) m/s, and it was going \(Expr.format(values.value["v"] ?? 0)) m/s."
        } else {
            let p = prediction ?? 0
            verdict = Experiment.verdict(predicted: p, measured: r.measured)
            let what: String = switch exp.kind {
            case .jump: "It landed \(Expr.format(r.measured)) m from the ledge"
            case .braking: "It stopped after \(Expr.format(r.measured)) m"
            default: "It reached \(Expr.format(r.measured)) m/s at the bottom"
            }
            text = "\(what). You predicted \(Expr.format(p)) \(exp.predictUnit ?? "")."
        }
        var xp = 0
        model.update { xp = model.engine.recordExperiment(&$0, good: verdict == .great, now: model.now) }
        Feedback.play(verdict == .great ? .correct : .wrong)
        outcome.value = Outcome(text: text, verdict: verdict, xp: xp)
        if let l = last.value, l.env != values.value { earlier.value = l }
        last.value = Ghost(run: r, env: values.value)
        if challenge, exp.kind == .jump {
            model.challengeLog.jumps.append(.init(gravity: gravity, guess: prediction ?? 0, measured: r.measured))
        }
        Announce.say(text)
    }

    // MARK: drawing

    private var stage: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 60, paused: run.value == nil || finished.value)) { tl in
            Canvas { ctx, size in
                let r = run.value
                let frame: ExperimentSample? = r.map { r in
                    if finished.value || reduceMotion { return r.samples.last! }
                    let t = tl.date.timeIntervalSince(started.value) * playback
                    return r.samples[min(r.samples.count - 1, max(0, Int(t * 60)))]
                }
                ExperimentDrawing(exp: exp, env: values.value, run: r, frame: frame, prediction: exp.isYesNo ? nil : prediction, finished: finished.value, ghost: ghost)
                    .draw(&ctx, size)
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(.white.opacity(0.08), lineWidth: 1))
        .overlay(alignment: .topTrailing) {
            if run.value != nil && playback > 1 && !finished.value {
                Text("×\(Int(playback)) speed").font(.caption.weight(.black)).padding(8)
            }
        }
        .accessibilityElement()
        .accessibilityLabel(run.value == nil ? "\(exp.title): set the numbers and make a prediction" : finished.value ? (outcome.value?.text ?? "") : "Running")
    }
}

/// Draws one frame of an experiment, scaled to fit, with a ruler, the prediction and the result.
private struct ExperimentDrawing {
    let exp: Experiment
    let env: [String: Double]
    let run: ExperimentRun?
    let frame: ExperimentSample?
    let prediction: Double?
    let finished: Bool
    var ghost: (run: ExperimentRun, label: String)? = nil

    func draw(_ ctx: inout GraphicsContext, _ size: CGSize) {
        let preview = run ?? exp.simulate(env)
        var xs = preview.samples.map(\.x), ys = preview.samples.map(\.y)
        if let g = ghost, exp.kind != .corner { xs += g.run.samples.map(\.x); ys += g.run.samples.map(\.y) }
        if let p = prediction, exp.kind == .jump || exp.kind == .braking { xs.append(p) }
        if exp.kind == .corner { xs += [-env["r"]! * 0.3, env["r"]! * 1.1]; ys += [env["r"]! * 1.1] }
        ys.append(0)
        let minX = xs.min()!, maxX = max(xs.max()!, minX + 1), minY = ys.min()!, maxY = max(ys.max()!, minY + 1)
        let pad: CGFloat = 34
        let scale = min((size.width - 2 * pad) / (maxX - minX), (size.height - 2 * pad) / (maxY - minY))
        func P(_ x: Double, _ y: Double) -> CGPoint {
            CGPoint(x: pad + (x - minX) * scale, y: size.height - pad - (y - minY) * scale)
        }
        let ground = Color.white.opacity(0.35), accent = Theme.accent, sky = Theme.sky, purple = Color(hex: "#b388ff")
        let moon = (env["g"] ?? 9.8) < 4
        let full = CGRect(origin: .zero, size: size)

        // the sky: night with stars on the Moon, dusk blue on Earth
        ctx.fill(Path(full), with: .linearGradient(Gradient(colors: moon ? [Color(hex: "#05070f"), Color(hex: "#151a2e")] : [Color(hex: "#0d1b3d"), Color(hex: "#2a4a7a")]),
                                                  startPoint: .zero, endPoint: CGPoint(x: 0, y: size.height)))
        if moon {
            var rng = SeededRNG(seed: 7)
            for _ in 0..<60 {
                let x = CGFloat(rng.next() % 1000) / 1000 * size.width, y = CGFloat(rng.next() % 1000) / 1000 * size.height * 0.7
                let r = CGFloat(rng.next() % 3) * 0.5 + 0.6
                ctx.fill(Path(ellipseIn: CGRect(x: x, y: y, width: r, height: r)), with: .color(.white.opacity(0.5 + Double(rng.next() % 50) / 100)))
            }
            // Earth hanging in the black sky
            let e = CGPoint(x: size.width - 46, y: 44)
            ctx.fill(Path(ellipseIn: CGRect(x: e.x - 14, y: e.y - 14, width: 28, height: 28)), with: .radialGradient(Gradient(colors: [Color(hex: "#6fc3ff"), Color(hex: "#1b5fa8")]), center: CGPoint(x: e.x - 4, y: e.y - 4), startRadius: 1, endRadius: 18))
        }

        switch exp.kind {
        case .jump, .braking, .hill:
            // the ground: grey regolith on the Moon, grass-edged earth otherwise
            let gy = P(minX, 0).y
            ctx.fill(Path(CGRect(x: 0, y: gy, width: size.width, height: size.height - gy)),
                     with: .linearGradient(Gradient(colors: moon ? [Color(hex: "#5b5f6b"), Color(hex: "#2e313a")] : [Color(hex: "#3b6b3a"), Color(hex: "#203a22")]),
                                           startPoint: CGPoint(x: 0, y: gy), endPoint: CGPoint(x: 0, y: size.height)))
            if moon {
                for (cx, w) in [(0.62, 26.0), (0.83, 14.0), (0.4, 18.0)] {
                    ctx.fill(Path(ellipseIn: CGRect(x: size.width * cx - w / 2, y: gy + 6, width: w, height: w * 0.3)), with: .color(.black.opacity(0.25)))
                }
            }
            var g = Path(); g.move(to: CGPoint(x: 0, y: gy)); g.addLine(to: CGPoint(x: size.width, y: gy))
            ctx.stroke(g, with: .color(moon ? .white.opacity(0.4) : Color(hex: "#7cd36b")), lineWidth: 2)
            if exp.kind == .jump {
                let h = env["h"] ?? 10
                // a rock cliff with a striped lip at the edge
                let cliff = CGRect(x: 0, y: P(minX, h).y, width: P(0, 0).x, height: gy - P(minX, h).y)
                ctx.fill(Path(cliff), with: .linearGradient(Gradient(colors: moon ? [Color(hex: "#7a7e8a"), Color(hex: "#454955")] : [Color(hex: "#8a6a4a"), Color(hex: "#4f3b2a")]),
                                                            startPoint: CGPoint(x: 0, y: cliff.minY), endPoint: CGPoint(x: 0, y: cliff.maxY)))
                ctx.fill(Path(CGRect(x: 0, y: cliff.minY, width: cliff.width, height: 4)), with: .color(.white.opacity(0.35)))
                for k in 0..<4 {
                    let y = cliff.minY + 8 + CGFloat(k * 7)
                    guard y + 4 < cliff.maxY else { break }
                    ctx.fill(Path(CGRect(x: cliff.maxX - 7, y: y, width: 7, height: 4)), with: .color(k % 2 == 0 ? accent : .black))
                }
                ctx.draw(Text("h = \(Expr.format(h)) m").font(.system(size: 11, weight: .bold)).foregroundColor(.white.opacity(0.8)), at: CGPoint(x: cliff.midX, y: cliff.midY))
            }
            if exp.kind == .hill {
                let h = env["h"] ?? 20, foot = h / tan(Double.pi / 6)
                var hill = Path(); hill.move(to: P(0, h)); hill.addLine(to: P(foot, 0)); hill.addLine(to: P(0, 0)); hill.closeSubpath()
                ctx.fill(hill, with: .linearGradient(Gradient(colors: [Color(hex: "#4f8a4c"), Color(hex: "#2a4d2b")]), startPoint: P(0, h), endPoint: P(0, 0)))
                var slope = Path(); slope.move(to: P(0, h)); slope.addLine(to: P(foot, 0))
                ctx.stroke(slope, with: .color(Color(hex: "#7cd36b")), lineWidth: 2)
                ctx.draw(Text("h = \(Expr.format(h)) m").font(.system(size: 11, weight: .bold)).foregroundColor(.white.opacity(0.6)), at: CGPoint(x: P(0, h / 2).x + 30, y: P(0, h / 2).y))
            }
            // ruler from the edge (jump) or the start (braking)
            if exp.kind != .hill {
                // ticks at least 46 points apart so the labels never run together
                let step = niceStep(max((maxX - max(0, minX)) / 6, 46 / scale))
                var x = 0.0
                while x <= maxX + 0.001 {
                    var t = Path(); t.move(to: P(x, 0)); t.addLine(to: CGPoint(x: P(x, 0).x, y: P(x, 0).y + 6))
                    ctx.stroke(t, with: .color(ground), lineWidth: 1)
                    ctx.draw(Text("\(Expr.format(x)) m").font(.system(size: 10, weight: .bold)).foregroundColor(.white.opacity(0.6)), at: CGPoint(x: P(x, 0).x, y: P(x, 0).y + 16))
                    x += step
                }
            }
            // the prediction flag
            if let p = prediction, exp.kind != .hill {
                var f = Path(); f.move(to: P(p, 0)); f.addLine(to: CGPoint(x: P(p, 0).x, y: P(p, 0).y - 58))
                ctx.stroke(f, with: .color(purple), style: StrokeStyle(lineWidth: 2, dash: [5, 4]))
                ctx.draw(Text("your guess").font(.system(size: 10, weight: .heavy)).foregroundColor(purple), at: CGPoint(x: P(p, 0).x, y: P(p, 0).y - 66))
            }
        case .corner:
            let r = env["r"] ?? 40
            var road = Path()
            road.move(to: P(r, -r * 0.3)); road.addLine(to: P(r, 0))
            road.addArc(center: P(0, 0), radius: r * scale, startAngle: .degrees(0), endAngle: .degrees(-90), clockwise: true)
            road.addLine(to: P(-r * 0.3, r))
            let w = max(14, 8 * scale)
            ctx.stroke(road, with: .color(.white), style: StrokeStyle(lineWidth: w + 6, lineCap: .butt))
            ctx.stroke(road, with: .color(Theme.bad), style: StrokeStyle(lineWidth: w + 6, lineCap: .butt, dash: [8, 8]))
            ctx.stroke(road, with: .color(Color(hex: "#2a2f3f")), style: StrokeStyle(lineWidth: w, lineCap: .butt))
            ctx.stroke(road, with: .color(.white.opacity(0.5)), style: StrokeStyle(lineWidth: 1.5, dash: [6, 6]))
            ctx.draw(Text("r = \(Expr.format(r)) m").font(.system(size: 11, weight: .bold)).foregroundColor(.white.opacity(0.6)), at: P(r * 0.45, r * 0.45))
        }

        // the earlier run, faint, with what was different about it
        if let g = ghost, exp.kind != .corner {
            var t = Path()
            for (k, s) in g.run.samples.enumerated() { k == 0 ? t.move(to: P(s.x, s.y)) : t.addLine(to: P(s.x, s.y)) }
            ctx.stroke(t, with: .color(.white.opacity(0.35)), style: StrokeStyle(lineWidth: 2, dash: [2, 4]))
            if let end = g.run.samples.last {
                let e = P(end.x, end.y)
                ctx.fill(Path(ellipseIn: CGRect(x: e.x - 4, y: e.y - 4, width: 8, height: 8)), with: .color(.white.opacity(0.5)))
                ctx.draw(Text("last run (\(g.label))").font(.system(size: 10, weight: .heavy)).foregroundColor(.white.opacity(0.6)),
                         at: CGPoint(x: e.x, y: e.y - 14))
            }
        }
        // the path so far and the car
        guard let run, let frame else {
            // the car waiting at the start
            if let s = preview.samples.first, exp.kind != .corner { drawCar(&ctx, at: P(s.x, s.y)) }
            ctx.draw(Text("Set the numbers, make a prediction, then run it").font(.system(size: 13, weight: .semibold)).foregroundColor(.white.opacity(0.8)),
                     at: CGPoint(x: size.width / 2, y: 22))
            return
        }
        var trail = Path()
        let shown = run.samples.prefix { $0.t <= frame.t + 1e-9 }
        for (k, s) in shown.enumerated() { k == 0 ? trail.move(to: P(s.x, s.y)) : trail.addLine(to: P(s.x, s.y)) }
        ctx.stroke(trail, with: .color(sky.opacity(0.7)), style: StrokeStyle(lineWidth: 2, dash: [3, 3]))
        let c = P(frame.x, frame.y)
        if finished, exp.kind == .jump {
            // a puff of dust where it landed
            for k in 0..<5 {
                let dx = CGFloat(k - 2) * 7, r = CGFloat(5 + (k % 2) * 3)
                ctx.fill(Path(ellipseIn: CGRect(x: c.x + dx - r, y: c.y - r - 2, width: r * 2, height: r * 1.4)), with: .color(.white.opacity(0.18)))
            }
        }
        drawCar(&ctx, at: c)
        ctx.draw(Text(String(format: "t = %.1f s   v = %.1f m/s", frame.t, frame.v)).font(.system(size: 12, weight: .heavy).monospacedDigit()).foregroundColor(accent),
                 at: CGPoint(x: size.width / 2, y: 18))
        if finished, exp.kind == .jump || exp.kind == .braking {
            var m = Path(); m.move(to: P(run.measured, 0)); m.addLine(to: CGPoint(x: P(run.measured, 0).x, y: P(run.measured, 0).y - 30))
            ctx.stroke(m, with: .color(Theme.good), lineWidth: 3)
            ctx.draw(Text("\(Expr.format(run.measured)) m").font(.system(size: 12, weight: .black)).foregroundColor(Theme.good),
                     at: CGPoint(x: P(run.measured, 0).x, y: P(run.measured, 0).y - 38))
        }
    }

    /// A small side-on racing car with its wheels on the point given.
    private func drawCar(_ ctx: inout GraphicsContext, at c: CGPoint) {
        let body = Path(roundedRect: CGRect(x: c.x - 14, y: c.y - 12, width: 28, height: 8), cornerRadius: 3)
        ctx.fill(body, with: .linearGradient(Gradient(colors: [Theme.accent.mix(with: .white, by: 0.3), Theme.accent]), startPoint: CGPoint(x: c.x, y: c.y - 12), endPoint: CGPoint(x: c.x, y: c.y - 4)))
        // cockpit and rear wing
        // light trim so the car reads against a black sky too
        let trim = Color(hex: "#e6ebf5")
        ctx.fill(Path(ellipseIn: CGRect(x: c.x - 4, y: c.y - 16, width: 9, height: 6)), with: .color(Theme.sky))
        ctx.fill(Path(CGRect(x: c.x - 15, y: c.y - 17, width: 3, height: 7)), with: .color(trim))
        ctx.fill(Path(CGRect(x: c.x - 17, y: c.y - 18, width: 7, height: 2)), with: .color(trim))
        for wx in [c.x - 9, c.x + 9] {
            ctx.fill(Path(ellipseIn: CGRect(x: wx - 4.5, y: c.y - 9, width: 9, height: 9)), with: .color(.black))
            ctx.fill(Path(ellipseIn: CGRect(x: wx - 1.5, y: c.y - 6, width: 3, height: 3)), with: .color(.white.opacity(0.6)))
        }
    }

    /// 1, 2 or 5 times a power of ten.
    private func niceStep(_ raw: Double) -> Double {
        let p = pow(10, floor(log10(max(raw, 0.001))))
        for m in [1.0, 2, 5, 10] where m * p >= raw { return m * p }
        return 10 * p
    }
}
