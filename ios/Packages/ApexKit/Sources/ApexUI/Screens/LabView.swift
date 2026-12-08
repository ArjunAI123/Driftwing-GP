import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The Physics Lab: change gravity, grip, engine force and mass, drive a lap, and see what changed. Nothing here is
/// saved as a best time or medal, because the physics isn't the race physics.
struct LabView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    @Environment(\.verticalSizeClass) private var vClass
    private var short: Bool { vClass == .compact }
    @StateObject private var gravity = Local(3)     // index into worlds (Planet Apex: the game's own)
    @StateObject private var grip = Local(2)        // index into surfaces
    @StateObject private var engine = Local(1)      // index into engines
    @StateObject private var mass = Local(1)        // index into masses
    @StateObject private var track = Local(Courses.redRock)
    @StateObject private var rc = Local<RaceController?>(nil)
    @StateObject private var paused = Local(false)
    @StateObject private var report = Local<Report?>(nil)
    /// Every run this visit, newest first, so changes can be compared side by side.
    @StateObject private var log = Local<[Report]>([])

    struct World { let name: String; let g: Double; let icon: String }
    struct Surface { let name: String; let grip: Double; let icon: String }
    struct Report { let time: Double; let airtime: Double?; let jump: Double?; let world: World; let surface: Surface; let setup: CarSetup }
    struct Option { let name: String; let value: Double; let icon: String }

    static let worlds = [World(name: "Moon", g: 1.6, icon: "moon.fill"), World(name: "Mars", g: 3.7, icon: "circle.fill"),
                         World(name: "Earth", g: 9.8, icon: "globe.americas.fill"), World(name: "Planet Apex", g: 24, icon: "sparkles"),
                         World(name: "Heavy world", g: 40, icon: "scalemass.fill")]
    static let surfaces = [Surface(name: "Ice", grip: 3, icon: "snowflake"), Surface(name: "Wet road", grip: 6, icon: "drop.fill"),
                           Surface(name: "Dry road", grip: 9, icon: "road.lanes"), Surface(name: "Race tyres", grip: 13, icon: "flame.fill")]

    static let engines = [Option(name: "Gentle", value: 16_000, icon: "tortoise.fill"), Option(name: "Standard", value: 24_000, icon: "engine.combustion.fill"),
                          Option(name: "Powerful", value: 32_000, icon: "hare.fill")]
    static let masses = [Option(name: "Light", value: 600, icon: "leaf.fill"), Option(name: "Standard", value: 800, icon: "car.fill"),
                         Option(name: "Heavy", value: 1_100, icon: "scalemass.fill")]
    private var setup: CarSetup { CarSetup(engineN: Self.engines[engine.value].value, massKg: Self.masses[mass.value].value) }

    private var tracks: [TrackDef] { Courses.all.filter { $0.practice == false && model.courseUnlocked($0.id) } }

    var body: some View {
        ZStack {
            if let c = rc.value, report.value == nil {
                RaceView(controller: c, car: model.car, color: model.progress.carColor) { paused.value = true }
                    .onChange(of: c.phase) { _, p in if p == .finished { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { finish(c) } } }
                if paused.value {
                    PauseMenu(onResume: { paused.value = false; rc.value?.recenter() }, onRestart: { drive() }, onQuit: { rc.value = nil; paused.value = false })
                }
            } else {
                CenteredScroll { setupView.padding(short ? 14 : 24).frame(maxWidth: large ? 900 : 760) }
                    .background(AppBackdrop())
            }
        }
        .foregroundStyle(.white)
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    private var setupView: some View {
        VStack(spacing: short ? 10 : 18) {
            HStack {
                Button { model.path.removeLast() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Close").accessibilityIdentifier("lab.close")
                Spacer()
                Label("Physics Lab", systemImage: "flask.fill").titleFont(large ? 40 : short ? 24 : 30)
                Spacer()
                Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).hidden()
            }
            Text("Change the laws of physics, then drive. Nothing here counts for medals.").font(short ? .subheadline : .headline).foregroundStyle(Theme.dim)
            Button { model.open(.experiments) } label: {
                HStack(spacing: 14) {
                    Image(systemName: "testtube.2").font(.title).foregroundStyle(Theme.accent)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Experiments").font(.headline)
                        Text("Predict a jump, a stop, a hill or a corner, then run it and see how close you were").font(.subheadline).foregroundStyle(Theme.dim)
                    }
                    Spacer()
                    Image(systemName: "chevron.right")
                }
                .padding().background(Theme.accent.opacity(0.14), in: RoundedRectangle(cornerRadius: 18))
                .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.accent.opacity(0.35), lineWidth: 1))
            }
            .buttonStyle(PressableStyle()).accessibilityIdentifier("lab.experiments")
            if let r = report.value { results(r) }
            if log.value.count > 1 { runLog }
            picker("Gravity", Self.worlds.map { ($0.name, $0.icon, String(format: "g = %g m/s²", $0.g)) }, selection: gravity)
            picker("Grip", Self.surfaces.map { ($0.name, $0.icon, String(format: "%g m/s² sideways", $0.grip)) }, selection: grip)
            picker("Engine", Self.engines.map { ($0.name, $0.icon, String(format: "F = %g kN", $0.value / 1000)) }, selection: engine)
            picker("Mass", Self.masses.map { ($0.name, $0.icon, String(format: "m = %g kg", $0.value)) }, selection: mass)
            Text(String(format: "a = F ÷ m = %g ÷ %g = %.1f m/s²", setup.engineN, setup.massKg, setup.acceleration))
                .font(.system(.subheadline, design: .monospaced).weight(.bold)).foregroundStyle(Theme.accent)
                .accessibilityLabel(String(format: "Acceleration equals force divided by mass: %.1f metres per second squared", setup.acceleration))
                .accessibilityIdentifier("lab.accel")
            HStack(spacing: 12) {
                HStack {
                    Text("Track").font(.headline)
                    Spacer()
                    Picker("Track", selection: $track.value) {
                        ForEach(tracks, id: \.id) { Text($0.name).tag($0.id) }
                    }
                    .tint(Theme.accent).accessibilityIdentifier("lab.track")
                    // lap times on different tracks can't be compared, so a new track starts a new log
                    .onChange(of: track.value) { _, _ in log.value = []; report.value = nil }
                }
                .padding(.horizontal, 12).frame(minHeight: 56)
                .background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 14))
                BigButton(title: report.value == nil ? "Drive it" : "Drive again", systemImage: "flag.checkered", id: "lab.drive") { drive() }
            }
        }
    }

    private func picker(_ title: String, _ options: [(String, String, String)], selection: Local<Int>) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(short ? .subheadline.weight(.bold) : .headline)
            HStack(spacing: 8) {
                ForEach(Array(options.enumerated()), id: \.offset) { k, o in
                    let on = selection.value == k
                    Button { selection.value = k; Feedback.play(.tap) } label: {
                        VStack(spacing: 4) {
                            Image(systemName: o.1).font(.title3)
                            Text(o.0).font(.caption.weight(.heavy)).lineLimit(1).minimumScaleFactor(0.7)
                            Text(o.2).font(.system(size: 10, weight: .semibold)).foregroundStyle(on ? .black.opacity(0.7) : Theme.dim).lineLimit(1).minimumScaleFactor(0.6)
                        }
                        .foregroundStyle(on ? .black : .white)
                        .frame(maxWidth: .infinity).padding(.vertical, short ? 6 : 10)
                        .background(on ? AnyShapeStyle(Theme.accent) : AnyShapeStyle(Theme.card.opacity(0.85)), in: RoundedRectangle(cornerRadius: 14))
                    }
                    .buttonStyle(PressableStyle())
                    .accessibilityLabel("\(o.0), \(o.2)").accessibilityAddTraits(on ? .isSelected : [])
                    .accessibilityIdentifier("lab.\(title.lowercased()).\(k)")
                }
            }
        }
    }

    private func results(_ r: Report) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("\(r.world.name), \(r.surface.name.lowercased()), \(Int(r.setup.massKg)) kg, \(Int(r.setup.engineN / 1000)) kN", systemImage: "flask.fill").font(.headline).foregroundStyle(Theme.accent)
            Text(String(format: "Lap time: %.2f s", r.time)).font(.title3.weight(.bold))
            if let a = r.airtime, let j = r.jump {
                Text(String(format: "Longest jump: %.2f s in the air, %.0f m long.", a, j)).font(.headline)
            }
            Text(insight(r)).font(.subheadline).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
        }
        .padding(16).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card.opacity(0.9), in: RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.accent.opacity(0.4), lineWidth: 1))
        .accessibilityIdentifier("lab.results")
    }

    /// A table of this visit's runs: change one thing at a time and see what it does.
    private var runLog: some View {
        let fastest = log.value.map(\.time).min() ?? 0
        return VStack(alignment: .leading, spacing: 6) {
            Label("Your experiments", systemImage: "list.bullet.clipboard.fill").font(.headline)
            Text("Change one thing at a time, so you know what made the difference.").font(.caption).foregroundStyle(Theme.dim)
            Grid(alignment: .leading, horizontalSpacing: 14, verticalSpacing: 6) {
                GridRow {
                    Text("Gravity"); Text("Grip"); Text("Car"); Text("Lap"); Text("Longest jump")
                }
                .font(.caption.weight(.heavy)).foregroundStyle(Theme.dim)
                ForEach(Array(log.value.enumerated()), id: \.offset) { _, r in
                    GridRow {
                        Text(r.world.name)
                        Text(r.surface.name)
                        Text(String(format: "%g kN, %g kg", r.setup.engineN / 1000, r.setup.massKg))
                        HStack(spacing: 4) {
                            Text(String(format: "%.2f s", r.time))
                            if r.time == fastest { Image(systemName: "bolt.fill").foregroundStyle(Theme.accent).accessibilityLabel("fastest") }
                        }
                        Text(r.airtime.map { String(format: "%.2f s", $0) } ?? "–")
                    }
                    .font(.subheadline.weight(.semibold).monospacedDigit())
                }
            }
        }
        .padding(16).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 18))
        .accessibilityElement(children: .contain).accessibilityIdentifier("lab.log")
    }

    /// One sentence on what the change did, worked out from the physics.
    private func insight(_ r: Report) -> String {
        let ratio = (24 / r.world.g).squareRoot()
        var s = r.world.g < 24
            ? String(format: "With g = %g, a fall from the same height takes √(24 ÷ %g) ≈ %.1f times longer than on Planet Apex. The road catches the car before it falls that far, but jumps still last longer and fly further (about 0.6 s and 40 m on Planet Apex).", r.world.g, r.world.g, ratio)
            : r.world.g > 24 ? String(format: "With g = %g, gravity pulls harder than on Planet Apex: jumps are short and the car lands sooner.", r.world.g)
            : "This is the game's normal gravity: g = 24 m/s²."
        if r.surface.grip < 9 { s += " Less grip means less push towards the centre in corners (v² ÷ r), so the car slides wide." }
        if r.surface.grip > 9 { s += " Extra grip lets the tyres push harder towards the centre, so corners hold at higher speed." }
        if r.setup != .standard {
            s += String(format: " Your car accelerates at %.1f m/s² (a = F ÷ m) and brakes at %.1f m/s², against 30 and 58 for the standard car.", r.setup.acceleration, r.setup.braking)
            if r.setup.massKg != CarSetup.standard.massKg { s += " Mass didn't change the jumps: gravity pulls a heavy car and a light one down at the same rate." }
        }
        return s
    }

    private func drive() {
        var P = Autopilot.raceParams
        P.G = Self.worlds[gravity.value].g
        P.grip = Self.surfaces[grip.value].grip
        setup.apply(to: &P)
        let run = RaceRun(track: Courses.track(track.value), car: model.car, laps: 1, params: P)
        rc.value = RaceController(mode: .race(run, goalTime: nil, medals: nil), settings: model.progress.controls, ghost: nil, units: .ms)
        report.value = nil
        paused.value = false
    }

    private func finish(_ c: RaceController) {
        let longest = c.run.flights.flights.max { $0.airtime < $1.airtime }
        let r = Report(time: c.run.time, airtime: longest?.airtime, jump: longest?.distance,
                       world: Self.worlds[gravity.value], surface: Self.surfaces[grip.value], setup: setup)
        report.value = r
        log.value = Array(([r] + log.value).prefix(8))
        rc.value = nil
        Feedback.play(.complete)
    }
}
