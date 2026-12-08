import SwiftUI
import Charts
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

// MARK: onboarding

/// First run: welcome → pick a car and colour → pick a course → choose controls → straight into
/// the course's first lesson. (The playground has one course and skips the car and course pages.)
public struct OnboardingView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    @StateObject private var page = Local(0)
    @StateObject private var placing = Local(false)
    public init() {}

    public var body: some View {
        switch page.value {
        case 0, 1:
            // the car on its podium on the left, the words on the right (the app is landscape)
            HStack(spacing: 20) {
                CarShowcase(car: page.value == 0 ? CarBuild.formula : model.car, color: model.progress.carColor)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                VStack(spacing: 16) {
                    Spacer(minLength: 0)
                    if page.value == 0 {
                        Text("Formula Labs Education").titleFont(large ? 72 : 46)
                            .foregroundStyle(LinearGradient(colors: [Color(hex: "#ffe066"), Theme.accent, Color(hex: "#ff9f1a")], startPoint: .top, endPoint: .bottom))
                            .shadow(color: Theme.accent.opacity(0.5), radius: 16)
                            .minimumScaleFactor(0.6)
                        Text("STEM Racing").titleFont(large ? 34 : 24)
                        Text("Race real physics. Every jump, turn and boost is maths and science you can measure.")
                            .font(large ? .title2 : .title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                        if model.hasCourseChoice {
                            HStack(spacing: 8) {
                                headline("\(model.curriculum.lessons.count)", "lessons", "book.fill")
                                headline("\(model.curriculum.subjects.count)", "courses", "graduationcap.fill")
                                headline("\(Courses.all.filter { !$0.practice }.count)", "tracks", "flag.checkered")
                            }
                        }
                        BigButton(title: "Let's go", systemImage: "arrow.right", id: "onboarding.start") { page.value = model.isPlayground ? 3 : 1 }
                        if model.hasSeveralPlayers {
                            Button("Not \(model.player.name)? Switch player") { model.choosingPlayer = true }
                                .font(.headline).foregroundStyle(Theme.sky).frame(minHeight: 44)
                                .accessibilityIdentifier("onboarding.switchPlayer")
                        }
                    } else {
                        Text("Pick your car").titleFont(large ? 44 : 32)
                        Text(model.car.specialty).font(.headline).foregroundStyle(Theme.dim).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                        CarPicker(compact: true, row: true)
                        BigButton(title: "Next", systemImage: "arrow.right", id: "onboarding.next") { page.value = model.hasCourseChoice ? 2 : 3 }
                    }
                    Spacer(minLength: 0)
                }
                .frame(maxWidth: large ? 580 : 440)
            }
            .padding(24).frame(maxWidth: .infinity, maxHeight: .infinity)
            .background {
                // a spotlight glow behind the podium, over the drifting backdrop
                ZStack {
                    CourseBackdrop(colors: [Theme.accent, Color(hex: "#ff7a1a"), Theme.sky])
                    RadialGradient(colors: [Theme.accent.opacity(0.3), .clear], center: UnitPoint(x: 0.28, y: 0.55), startRadius: 10, endRadius: large ? 520 : 300)
                        .ignoresSafeArea()
                }
            }
            .foregroundStyle(.white)
        case 2:
            coursePage
        default:
            steering
        }
    }

    private func headline(_ n: String, _ label: String, _ icon: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon).foregroundStyle(Theme.accent)
            Text(n).font(.system(.headline, design: .rounded).weight(.black))
            Text(label).font(.subheadline.weight(.semibold)).foregroundStyle(Theme.dim)
        }
        .padding(.horizontal, 12).padding(.vertical, 8)
        .background(.white.opacity(0.08), in: Capsule())
        .overlay(Capsule().stroke(.white.opacity(0.12), lineWidth: 1))
        .fixedSize()
    }

    @ViewBuilder private var coursePage: some View {
        if placing.value {
            PlacementView { id in
                placing.value = false
                if let id {
                    model.update { $0.subjectID = id }
                    withAnimation(.easeInOut(duration: 0.25)) { page.value = 3 }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(CourseBackdrop(colors: model.curriculum.subjects.map { Color(hex: $0.color) }))
            .foregroundStyle(.white)
        } else { courseList }
    }

    private var courseList: some View {
        VStack(spacing: 12) {
            CenteredScroll {
                VStack(spacing: 12) {
                    Text("Choose your course").titleFont(large ? 44 : 30)
                    Text("You can switch any time; progress in each course is kept.").font(large ? .title3 : .headline).foregroundStyle(Theme.dim)
                    Button { placing.value = true } label: {
                        Label("Not sure? Take a 1-minute quiz", systemImage: "questionmark.circle.fill").font(.headline.weight(.heavy))
                            .padding(.horizontal, 14).padding(.vertical, 8).background(Theme.sky.opacity(0.18), in: Capsule())
                    }
                    .foregroundStyle(Theme.sky).accessibilityIdentifier("onboarding.placement")
                    CourseGrid { s in
                        model.update { $0.subjectID = s.id }
                        withAnimation(.easeInOut(duration: 0.25)) { page.value = 3 }
                    }
                    .padding(.vertical, 10).padding(.horizontal, 4)
                    if let note = FreeWorldNote.text(model) {
                        Text(note).font(.subheadline.weight(.semibold)).foregroundStyle(Theme.accent).multilineTextAlignment(.center)
                    }
                }
            }
            .scrollClipDisabled()
        }
        .padding(.horizontal, 24).padding(.vertical, 16)
        .frame(maxWidth: 1100).frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(CourseBackdrop(colors: model.curriculum.subjects.map { Color(hex: $0.color) }))
        .foregroundStyle(.white)
    }

    private var steering: some View {
        VStack(spacing: 24) {
            Spacer(minLength: 0)
            Group {
                Text("Steering").titleFont(large ? 44 : 28)
                    .onAppear {
                        if !MotionSource.isAvailable && model.progress.controls.mode == .tilt { model.update { $0.controls.mode = .touch } }
                        // new players start with some steering help; they can switch it off here or in Settings
                        if !model.progress.onboarded && model.progress.controls.steeringAssist == 0 { model.update { $0.controls.steeringAssist = 0.5 } }
                    }
                VStack(spacing: 10) {
                    Image(systemName: MotionSource.isAvailable ? "iphone.landscape" : "hand.tap.fill").font(.system(size: large ? 84 : 54)).foregroundStyle(Theme.accent)
                        .symbolEffect(.bounce, options: .repeat(2))
                    Text(MotionSource.isAvailable
                         ? "Tilt the device like a steering wheel. That's all: the car speeds up to 83 m/s (300 km/h) and slows down for turns by itself."
                         : "This device can't tilt-steer, so hold the left or right side of the screen to steer. The car speeds up and slows down by itself.")
                        .font(large ? .title2 : .title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).frame(maxWidth: large ? 720 : 560)
                }
                .accessibilityElement(children: .combine).accessibilityIdentifier("onboarding.steering")
                Toggle("Steering help (great for beginners)", isOn: Binding(
                    get: { model.progress.controls.steeringAssist > 0 },
                    set: { v in model.update { $0.controls.steeringAssist = v ? 0.5 : 0 } }))
                    .font(.headline).frame(maxWidth: 460).tint(Theme.good)
                    .accessibilityIdentifier("onboarding.assist")
                BigButton(title: "Start my first lesson", systemImage: "star.fill", id: "onboarding.finish") {
                    model.update { $0.onboarded = true }
                    if let first = model.engine.nextNode(model.progress) { model.open(first.kind == .lesson ? .lesson(first.id) : .race(first.id)) }
                }
            }
            Spacer(minLength: 0)
        }
        .padding(30).frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AppBackdrop()).foregroundStyle(.white)
    }

}

// MARK: garage

struct CarPicker: View {
    @Environment(AppModel.self) private var model
    var compact = false
    /// One scrolling row of small cards (onboarding) instead of a grid (garage).
    var row = false
    @StateObject private var lockedPaint = Local<String?>(nil)

    var body: some View {
        VStack(spacing: 16) {
            if row {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 10) { cards.frame(width: 150) }.padding(.horizontal, 4).padding(.vertical, 4)
                }
            } else {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 150), spacing: 12)], spacing: 12) { cards }
            }
            colours
        }
        .frame(maxWidth: 680)
    }

    @ViewBuilder private var cards: some View {
                ForEach(CarBuild.all) { c in
                    let unlocked = model.carUnlocked(c), on = model.progress.carID == c.id
                    Button { if unlocked { model.update { $0.carID = c.id } } } label: {
                        VStack(alignment: .leading, spacing: 6) {
                            HStack { Text(c.name).font(.headline.weight(.heavy)); Spacer(); if !unlocked { Image(systemName: "lock.fill") } }
                            Text(c.specialty).font(.caption).foregroundStyle(Theme.dim)
                            if !compact {
                                StatRow("Accel", c.ratings.acc); StatRow("Corners", c.ratings.hnd)
                            }
                            if !unlocked { Text("Needs \(c.medalsToUnlock) medal point\(c.medalsToUnlock == 1 ? "" : "s")").font(.caption2.weight(.bold)).foregroundStyle(Theme.accent) }
                        }
                        .padding(12).frame(maxWidth: .infinity, alignment: .leading)
                        .background(on ? Theme.accent.opacity(0.22) : Theme.card, in: RoundedRectangle(cornerRadius: 16))
                        .overlay(RoundedRectangle(cornerRadius: 16).stroke(on ? Theme.accent : .clear, lineWidth: 3))
                        .opacity(unlocked ? 1 : 0.6)
                    }
                    .buttonStyle(.plain).accessibilityIdentifier("car.\(c.id)").accessibilityAddTraits(on ? .isSelected : [])
                }
    }

    private var colours: some View {
        let badges = Dictionary(uniqueKeysWithValues: model.engine.badges(model.progress).map { ($0.id, $0) })
        return VStack(spacing: 8) {
            ForEach([Theme.paints.filter { $0.badge == nil }, Theme.paints.filter { $0.badge != nil }], id: \.first?.id) { row in
              HStack(spacing: 6) {
                if row.first?.badge != nil { Text("Badge paints").font(.caption.weight(.heavy)).foregroundStyle(Theme.dim) }
                ForEach(row) { p in
                    let badge = p.badge.flatMap { badges[$0] }
                    let open = model.isPlayground || badge?.earned ?? true
                    Button {
                        if open { model.update { $0.carColor = p.hex }; Feedback.play(.tap) } else { lockedPaint.value = p.name }
                    } label: {
                        Circle().fill(Color(hex: p.hex)).frame(width: 36, height: 36)
                            .overlay(Circle().stroke(.white, lineWidth: model.progress.carColor == p.hex ? 3 : 0))
                            .overlay { if !open { Image(systemName: "lock.fill").font(.caption.weight(.black)).foregroundStyle(.white).shadow(radius: 2) } }
                            .opacity(open ? 1 : 0.45)
                            .frame(width: 44, height: 44)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(open ? "\(p.name) paint" : "\(p.name) paint, locked. \(badge?.goal ?? "")")
                    .accessibilityAddTraits(model.progress.carColor == p.hex ? .isSelected : [])
                    .accessibilityIdentifier("paint.\(p.name.lowercased().replacingOccurrences(of: " ", with: "-"))")
                }
              }
            }
            if let name = lockedPaint.value, let p = Theme.paints.first(where: { $0.name == name }), let b = p.badge.flatMap({ badges[$0] }) {
                Label("\(p.name) comes with the \(b.title) badge: \(b.goal)", systemImage: "lock.fill")
                    .font(.caption.weight(.semibold)).foregroundStyle(Theme.accent).fixedSize(horizontal: false, vertical: true)
                    .accessibilityIdentifier("paint.lockedNote")
            }
        }
    }
}

struct StatRow: View {
    let name: String, value: Int
    init(_ n: String, _ v: Int) { name = n; value = v }
    var body: some View {
        HStack(spacing: 6) {
            Text(name).font(.caption2.weight(.semibold)).frame(width: 58, alignment: .leading)
            HStack(spacing: 2) { ForEach(0..<10, id: \.self) { k in RoundedRectangle(cornerRadius: 1.5).fill(k < value ? Theme.accent : .white.opacity(0.15)).frame(width: 7, height: 8) } }
        }
        .accessibilityElement().accessibilityLabel("\(name) \(value) out of 10")
    }
}

public struct GarageView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    @StateObject private var ticketFor = Local<TrackDef?>(nil)
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                Text("Garage").titleFont(34)
                let badges = model.engine.badges(model.progress)
                Button { model.open(.badges) } label: {
                    Label("Badges: \(badges.filter(\.earned).count) of \(badges.count)", systemImage: "trophy.fill")
                        .font(.headline).foregroundStyle(.black)
                        .padding(.horizontal, 16).padding(.vertical, 10)
                        .background(Theme.accent, in: Capsule())
                }
                .buttonStyle(PressableStyle()).accessibilityIdentifier("garage.badges")
                Text("Every car cruises at 83 m/s (300 km/h). They differ in how fast they get there and how fast they can take corners.").foregroundStyle(Theme.dim).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                Text("You have \(model.medalCount) medal points. Your best medal on each track counts: bronze 1, silver 2, gold 3, author 4.")
                    .font(.subheadline).foregroundStyle(Theme.dim).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).accessibilityIdentifier("garage.points")
                CarShowcase(car: model.car, color: model.progress.carColor).frame(height: large ? 440 : 240).frame(maxWidth: large ? 900 : 680)
                    .background { RadialGradient(colors: [Color(hex: model.progress.carColor).opacity(0.3), .clear], center: .center, startRadius: 10, endRadius: large ? 420 : 260) }
                CarPicker()
                Text("Free race").titleFont(24)
                let tickets = model.engine.raceTickets(model.progress)
                if !model.entitled {
                    Label(tickets == 0 ? "Finish a lesson to earn a race ticket for any track, even a locked one."
                                       : "You have \(tickets) race ticket\(tickets == 1 ? "" : "s"). Use one to race any locked track once.",
                          systemImage: "ticket.fill")
                        .font(.headline).foregroundStyle(Color(hex: "#ffc23d"))
                        .padding(12).frame(maxWidth: 680, alignment: .leading)
                        .background(Color(hex: "#ffc23d").opacity(0.12), in: RoundedRectangle(cornerRadius: 14))
                        .accessibilityIdentifier("garage.tickets")
                }
                let courses = Courses.all.filter { !$0.practice }
                ForEach(courses.filter { model.courseUnlocked($0.id) }, id: \.id) { d in courseRow(d, locked: false) }
                let locked = courses.filter { !model.courseUnlocked($0.id) }
                if !locked.isEmpty {
                    Text("\(locked.count) more tracks come with the unlock").font(.headline).foregroundStyle(Theme.dim).padding(.top, 8)
                    ForEach(locked, id: \.id) { d in courseRow(d, locked: true) }
                }
            }
            .padding(24).frame(maxWidth: .infinity)
        }
        .background(AppBackdrop()).foregroundStyle(.white)
        .confirmationDialog("Use a race ticket?", isPresented: Binding(get: { ticketFor.value != nil }, set: { if !$0 { ticketFor.value = nil } }), presenting: ticketFor.value) { d in
            Button("Race \(d.name) (1 ticket)") {
                model.update { model.engine.spendTicket(&$0) }
                Feedback.play(.unlock)
                model.open(.freeRace(d.id))
            }
            Button("Not now", role: .cancel) {}
        } message: { d in
            Text("One race on \(d.name). You have \(model.engine.raceTickets(model.progress)) ticket\(model.engine.raceTickets(model.progress) == 1 ? "" : "s").")
        }
    }

    private func courseRow(_ d: TrackDef, locked: Bool) -> some View {
        Button {
            if !locked { model.open(.freeRace(d.id)) }
            else if model.engine.raceTickets(model.progress) > 0 { ticketFor.value = d }
            else { model.open(.unlock) }
        } label: {
            HStack {
                VStack(alignment: .leading) {
                    Text(d.name).font(.headline)
                    Text(d.tag).font(.caption).foregroundStyle(Theme.dim)
                    if let h = d.hazard { Text(h.kind == .lava ? "Lava below: fall in and you sink" : "Water below: fall in and you splash down").font(.caption2).foregroundStyle(Theme.accent) }
                }
                Spacer()
                if let best = model.progress.bestTimes[d.id] {
                    Text(String(format: "%.2f s", Double(best) / 1000)).font(.subheadline.weight(.bold).monospacedDigit()).foregroundStyle(Theme.dim)
                        .accessibilityLabel(String(format: "best %.2f seconds", Double(best) / 1000))
                }
                if let m = model.progress.medals[d.id] { Image(systemName: "medal.fill").foregroundStyle(medalColor(m)).accessibilityLabel("\(m.rawValue) medal") }
                if locked && model.engine.raceTickets(model.progress) > 0 {
                    Label("1 ticket", systemImage: "ticket.fill").font(.caption.weight(.heavy)).foregroundStyle(.black)
                        .padding(.horizontal, 8).padding(.vertical, 4).background(Color(hex: "#ffc23d"), in: Capsule())
                } else {
                    Image(systemName: locked ? "lock.fill" : "play.fill")
                }
            }
            .padding().background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
            .opacity(locked && model.engine.raceTickets(model.progress) == 0 ? 0.6 : 1)
        }
        .buttonStyle(.plain).frame(maxWidth: 680)
        .accessibilityIdentifier("track.\(d.id)")
        .accessibilityHint(locked ? (model.engine.raceTickets(model.progress) > 0 ? "Uses one race ticket." : "Part of the full game. Shows the unlock.") : "")
    }
}

// MARK: settings

public struct SettingsView: View {
    @Environment(AppModel.self) private var model
    public init() {}

    public var body: some View {
        let c = model.progress.controls
        Form {
            Section("Steering") {
                Picker("Controls", selection: Binding(get: { c.mode }, set: { v in model.update { $0.controls.mode = v } })) {
                    if MotionSource.isAvailable { Text("Tilt").tag(ControlSettings.Mode.tilt) }
                    Text("Screen sides").tag(ControlSettings.Mode.touch)
                }
                .accessibilityIdentifier("settings.mode")
                if c.mode == .tilt {
                    VStack(alignment: .leading) {
                        Text("Tilt sensitivity: full lock at \(Int(c.fullLockDegrees))°")
                        Slider(value: Binding(get: { c.sensitivity }, set: { v in model.update { $0.controls.sensitivity = v } }), in: 0...1)
                    }
                    VStack(alignment: .leading) {
                        Text("Dead zone: \(String(format: "%.0f", c.deadZone))°")
                        Slider(value: Binding(get: { c.deadZone }, set: { v in model.update { $0.controls.deadZone = v } }), in: 0...10, step: 1)
                    }
                    Text("However you hold the device when a race starts (or resumes) becomes straight ahead, so there's nothing to calibrate.").font(.caption)
                }
            }
            Section("Help and accessibility") {
                VStack(alignment: .leading) {
                    Text("Steering help: \(["Off", "Some", "Lots", "Steers for me"][min(3, Int((c.steeringAssist * 3).rounded()))])")
                    Slider(value: Binding(get: { c.steeringAssist }, set: { v in model.update { $0.controls.steeringAssist = v } }), in: 0...1, step: 1.0 / 3)
                        .accessibilityIdentifier("settings.assist")
                }
                Text("The car always works its own gas and brakes. With full steering help it steers itself too, so every race can be finished hands-free.").font(.caption)
                Toggle("Larger lesson text", isOn: Binding(get: { model.progress.largeText == true }, set: { v in model.update { $0.largeText = v } }))
                    .tint(Theme.good).accessibilityIdentifier("settings.largeText")
                Text("Lessons, questions and practice use bigger text, on top of the text size in the device's Settings. Races announce laps, gates and results to VoiceOver, and Reduce Motion turns off confetti and moving backgrounds.").font(.caption)
            }
            Section("Daily goal") {
                Picker("XP each day", selection: Binding(get: { model.engine.dailyGoal(model.progress) }, set: { v in model.update { $0.dailyGoal = v } })) {
                    ForEach(ProgressEngine.dailyGoals, id: \.xp) { g in Text("\(g.name): \(g.xp) XP").tag(g.xp) }
                }
                .accessibilityIdentifier("settings.goal")
                Text("A lesson earns about 20 to 30 XP, a race 5 to 40. The ring next to your XP on the map fills as you go. Every third day you reach it earns a streak freeze (up to 2), which keeps your streak going if you miss a day.").font(.caption)
            }
            Section("Sound") {
                Toggle("Menu and lesson sounds", isOn: Binding(
                    get: { model.progress.soundEffects ?? true },
                    set: { v in model.update { $0.soundEffects = v }; Feedback.enabled = v; if v { Feedback.play(.tap) } }))
                    .tint(Theme.good).accessibilityIdentifier("settings.sounds")
                Text("Sounds follow the silent switch and play alongside your own music.").font(.caption)
            }
        }
        .scrollContentBackground(.hidden)
        .background(AppBackdrop())
        .navigationTitle("Settings")
    }
}

// MARK: parents

/// Keeps purchases, settings for grown-ups and the one outside link away from young children:
/// hold the button for 2 seconds, then answer a multiplication written in words.
public struct ParentGateView: View {
    var onPass: () -> Void
    var onCancel: () -> Void
    @StateObject private var holding = Local(false)
    @StateObject private var unlocked = Local(false)
    @StateObject private var answer = Local("")
    @StateObject private var problem = Local(ParentGateView.makeProblem())
    @StateObject private var wrong = Local(false)

    public init(onPass: @escaping () -> Void, onCancel: @escaping () -> Void) { self.onPass = onPass; self.onCancel = onCancel }

    static func makeProblem() -> (a: Int, b: Int) {
        var g = SystemRandomNumberGenerator()
        while true { let a = Int.random(in: 13...49, using: &g), b = Int.random(in: 3...9, using: &g); if a * b >= 100 { return (a, b) } }
    }

    public var body: some View {
        VStack(spacing: 20) {
            Text("For grown-ups").titleFont()
            if !unlocked.value {
                Text("Press and hold the button for 2 seconds.").font(.title3)
                Text(holding.value ? "Keep holding…" : "Hold")
                    .font(.title2.weight(.heavy)).foregroundStyle(.black).frame(width: 220, height: 70)
                    .background(holding.value ? Theme.good : Theme.accent, in: Capsule())
                    .onLongPressGesture(minimumDuration: 2, pressing: { holding.value = $0 }) { unlocked.value = true }
                    .accessibilityIdentifier("gate.hold")
                    .accessibilityAction { unlocked.value = true }
            } else {
                Text("Type the answer to").font(.title3)
                Text("\(NumberWords.say(problem.value.a)) times \(NumberWords.say(problem.value.b))")
                    .font(.title2.weight(.bold)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).accessibilityIdentifier("gate.problem")
                NumberField(text: $answer.value).frame(maxWidth: 260)
                if wrong.value { Text("That's not right. Here's a new one.").foregroundStyle(Theme.bad) }
                BigButton(title: "Continue", id: "gate.submit") {
                    if Int(answer.value.trimmingCharacters(in: .whitespaces)) == problem.value.a * problem.value.b { onPass() }
                    else { wrong.value = true; answer.value = ""; problem.value = Self.makeProblem() }
                }
            }
            Button("Cancel", action: onCancel).foregroundStyle(Theme.sky)
        }
        .padding(30).frame(maxWidth: .infinity, maxHeight: .infinity).background(AppBackdrop()).foregroundStyle(.white)
    }
}

enum NumberWords {
    static let ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
                       "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
    static let tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
    static func say(_ n: Int) -> String {
        if n < 20 { return ones[n] }
        if n < 100 { return tens[n / 10] + (n % 10 == 0 ? "" : "-" + ones[n % 10]) }
        return ones[n / 100] + " hundred" + (n % 100 == 0 ? "" : " and " + say(n % 100))
    }
}

/// "This week" at the top of the parent dashboard: the week in numbers, topics, and a share button.
struct WeekCard: View {
    let summary: WeeklySummary
    let goal: Int
    var calendar: [ActivityDay] = []

    var body: some View {
        let s = summary
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label("This week", systemImage: "calendar").font(.title3.weight(.heavy))
                Spacer()
                ShareLink(item: s.shareText) { Label("Share", systemImage: "square.and.arrow.up").font(.subheadline.weight(.bold)) }
                    .foregroundStyle(Theme.sky).accessibilityIdentifier("parent.share")
            }
            Text(s.headline).font(.headline).accessibilityIdentifier("parent.weekHeadline")
            HStack(spacing: 10) {
                pill("\(s.xp)", "XP", "bolt.fill", Theme.accent)
                pill("\(s.goalDays)/7", "goal days (\(goal) XP)", "target", Theme.good)
                pill("\(s.mistakesOpen)", "mistakes to fix", "wrench.and.screwdriver.fill", Theme.sky)
            }
            if !calendar.isEmpty { activity }
            if !s.topics.isEmpty { row("Practised", s.topics, "book.fill", .white) }
            if !s.strongest.isEmpty { row("Strongest", s.strongest, "star.fill", Theme.good) }
            if !s.toPractise.isEmpty { row("Worth practising", s.toPractise, "arrow.triangle.2.circlepath", Theme.accent) }
        }
        .padding(16)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.accent.opacity(0.3), lineWidth: 1))
        .accessibilityElement(children: .contain).accessibilityIdentifier("parent.week")
    }

    /// The last five weeks: a filled square for each day played, green when the goal was met.
    private var activity: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 4) {
                ForEach(["M", "T", "W", "T", "F", "S", "S"].indices, id: \.self) { k in
                    Text(["M", "T", "W", "T", "F", "S", "S"][k]).font(.caption2.weight(.heavy)).foregroundStyle(Theme.dim).frame(width: 26)
                }
            }
            LazyVGrid(columns: Array(repeating: GridItem(.fixed(26), spacing: 4), count: 7), alignment: .leading, spacing: 4) {
                ForEach(calendar) { d in
                    Text("\(d.dayOfMonth)").font(.system(size: 10, weight: .bold)).monospacedDigit()
                        .foregroundStyle(d.future ? .clear : d.played ? Color.black : Theme.dim)
                        .frame(width: 26, height: 22)
                        .background(d.future ? Color.clear : d.goalMet ? Theme.good : d.played ? Theme.accent : Color.white.opacity(0.06), in: RoundedRectangle(cornerRadius: 5))
                }
            }
            HStack(spacing: 12) {
                Label("played", systemImage: "square.fill").foregroundStyle(Theme.accent)
                Label("daily goal reached", systemImage: "square.fill").foregroundStyle(Theme.good)
            }
            .font(.caption2.weight(.semibold))
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Last five weeks: played on \(calendar.filter(\.played).count) days, daily goal reached on \(calendar.filter(\.goalMet).count).")
        .accessibilityIdentifier("parent.calendar")
    }

    private func pill(_ value: String, _ label: String, _ icon: String, _ c: Color) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Label(value, systemImage: icon).font(.title3.weight(.heavy)).foregroundStyle(c).monospacedDigit()
            Text(label).font(.caption).foregroundStyle(Theme.dim).lineLimit(2).minimumScaleFactor(0.8)
        }
        .padding(10).frame(maxWidth: .infinity, alignment: .leading)
        .background(.white.opacity(0.05), in: RoundedRectangle(cornerRadius: 12))
        .accessibilityElement(children: .combine)
    }

    private func row(_ title: String, _ items: [String], _ icon: String, _ c: Color) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            Image(systemName: icon).foregroundStyle(c)
            Text(title).font(.subheadline.weight(.heavy)).foregroundStyle(c)
            Text(items.joined(separator: ", ")).font(.subheadline).fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
    }
}

/// Parent dashboard: the hardest topics so far and the strongest, from the child's answers.
struct FocusCard: View {
    let practise: [ProgressEngine.FocusTopic]
    let strongest: [ProgressEngine.FocusTopic]

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label("Worth practising", systemImage: "target").font(.title3.weight(.heavy))
            if practise.isEmpty && strongest.isEmpty {
                Text("After a few lessons this shows which topics need another look and which are going well.")
                    .font(.callout).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
            } else if practise.isEmpty {
                Text("Nothing stands out as hard right now.").font(.callout).foregroundStyle(Theme.good)
            }
            ForEach(practise) { row($0, icon: "exclamationmark.circle.fill", tint: Theme.accent) }
            if !practise.isEmpty {
                Text("These come back by themselves in Practice and \"Fix your mistakes\" on the map. Asking your child to explain one out loud helps too.")
                    .font(.caption).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
            }
            if !strongest.isEmpty {
                Text("Going well").font(.headline).padding(.top, 4)
                ForEach(strongest) { row($0, icon: "checkmark.circle.fill", tint: Theme.good) }
            }
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
        .accessibilityIdentifier("parent.focus")
    }

    private func row(_ t: ProgressEngine.FocusTopic, icon: String, tint: Color) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            Image(systemName: icon).foregroundStyle(tint)
            VStack(alignment: .leading, spacing: 2) {
                Text(t.report.name).font(.headline)
                Text(t.detail).font(.caption.weight(.semibold)).foregroundStyle(Theme.dim)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

/// Parent dashboard: an optional daily reminder at a time the parent picks.
struct ReminderSection: View {
    @Environment(AppModel.self) private var model
    @StateObject private var denied = Local(false)

    var body: some View {
        let on = model.progress.reminderMinutes != nil
        VStack(alignment: .leading, spacing: 10) {
            Toggle(isOn: Binding(get: { on }, set: { v in
                if v {
                    Task {
                        if await Reminders.requestPermission() { model.update { $0.reminderMinutes = 17 * 60 } } else { denied.value = true }
                    }
                } else { model.update { $0.reminderMinutes = nil } }
            })) {
                Label("Daily reminder", systemImage: "bell.fill").font(.headline)
            }
            .tint(Theme.good).accessibilityIdentifier("parent.reminder")
            if on {
                DatePicker("Time", selection: Binding(get: {
                    Calendar.current.date(byAdding: .minute, value: model.progress.reminderMinutes ?? 1020, to: Calendar.current.startOfDay(for: Date()))!
                }, set: { d in
                    let c = Calendar.current.dateComponents([.hour, .minute], from: d)
                    model.update { $0.reminderMinutes = (c.hour ?? 17) * 60 + (c.minute ?? 0) }
                }), displayedComponents: .hourAndMinute)
                .accessibilityIdentifier("parent.reminderTime")
            }
            Text(denied.value ? "Notifications are off for this app. Turn them on in the device's Settings, then try again."
                              : "One gentle notification a day, skipped on days already played. It's made on this device; nothing is sent anywhere.")
                .font(.caption).foregroundStyle(denied.value ? Theme.accent : Theme.dim).fixedSize(horizontal: false, vertical: true)
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
    }
}

/// Parent dashboard: start one course again, or erase everything. Each asks first.
struct StartOverSection: View {
    @Environment(AppModel.self) private var model
    @StateObject private var resetCourse = Local<Curriculum.Subject?>(nil)
    @StateObject private var eraseAll = Local(false)

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(model.hasSeveralPlayers ? "Start over for \(model.player.name)" : "Start over").font(.headline)
            Text("Starting a course again clears its lessons, races and topics so a child can do it fresh; XP, medals and badges stay. Erasing everything starts from the title screen, keeping only this device's settings. Purchases are never affected: they belong to the Apple ID.")
                .font(.caption).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 10) {
                Menu {
                    ForEach(model.curriculum.subjects) { s in
                        Button(s.title) { resetCourse.value = s }
                    }
                } label: {
                    Label("Start a course again", systemImage: "arrow.counterclockwise").font(.subheadline.weight(.bold))
                        .padding(.horizontal, 12).padding(.vertical, 8).background(Theme.cardHi, in: Capsule())
                }
                .accessibilityIdentifier("parent.resetCourse")
                Button(role: .destructive) { eraseAll.value = true } label: {
                    Label("Erase everything", systemImage: "trash").font(.subheadline.weight(.bold))
                        .padding(.horizontal, 12).padding(.vertical, 8).background(Theme.bad.opacity(0.2), in: Capsule())
                }
                .foregroundStyle(Theme.bad).accessibilityIdentifier("parent.eraseAll")
            }
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
        .confirmationDialog("Start \(resetCourse.value?.title ?? "") again?", isPresented: Binding(get: { resetCourse.value != nil }, set: { if !$0 { resetCourse.value = nil } }), titleVisibility: .visible) {
            Button("Start again", role: .destructive) {
                if let s = resetCourse.value { model.update { model.engine.resetCourse(&$0, subject: s.id) } }
                resetCourse.value = nil
            }
            Button("Cancel", role: .cancel) { resetCourse.value = nil }
        } message: { Text("Its lessons and races will be locked again from the start. This can't be undone.") }
        .confirmationDialog("Erase everything?", isPresented: $eraseAll.value, titleVisibility: .visible) {
            Button("Erase everything", role: .destructive) { model.eraseEverything() }
            Button("Cancel", role: .cancel) {}
        } message: { Text(model.hasSeveralPlayers ? "All of \(model.player.name)'s progress, XP, badges, medals and best times will be deleted. Other players keep theirs. This can't be undone." : "All progress, XP, badges, medals and best times on this device will be deleted. This can't be undone.") }
    }
}

/// Progress by concept, time played and what's due, plus purchases. Shown only after the gate.
public struct ParentDashboardView: View {
    @Environment(AppModel.self) private var model
    @StateObject private var buying = Local(false)
    public init() {}

    public var body: some View {
        let reports = model.engine.report(model.progress, now: model.now)
        let minutes = model.engine.minutes(model.progress, lastDays: 7, now: model.now)
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                Text("Parent dashboard").titleFont(32)
                if model.hasSeveralPlayers {
                    HStack(spacing: 10) {
                        PlayerAvatar(player: model.player, size: 32)
                        Text("Showing \(model.player.name)'s progress").font(.headline)
                    }
                    .accessibilityElement(children: .combine)
                }
                WeekCard(summary: model.engine.weeklySummary(model.progress, now: model.now), goal: model.engine.dailyGoal(model.progress),
                         calendar: model.engine.activityCalendar(model.progress, now: model.now))
                let focus = model.engine.focus(model.progress, now: model.now)
                FocusCard(practise: focus.practise, strongest: focus.strongest)
                WorksheetSection()
                HStack(spacing: 24) {
                    stat("\(model.progress.xp)", "XP")
                    stat("\(model.streak)", "day streak")
                    stat("\(model.progress.nodes.values.filter(\.completed).count)/\(model.curriculum.allNodes.count)", "steps done")
                    if let best = model.progress.sprintBest { stat("\(best)", "Sprint best").accessibilityIdentifier("parent.sprintBest") }
                }
                Text("Time played (last 7 days)").font(.headline)
                Chart(minutes, id: \.day) { d in
                    BarMark(x: .value("Day", String(d.day.suffix(5))), y: .value("Minutes", d.minutes)).foregroundStyle(Theme.accent)
                }
                .frame(height: 160).chartYAxisLabel("minutes")
                Text("Courses").font(.headline)
                ForEach(model.curriculum.subjects) { s in
                    let prog = model.engine.subjectProgress(model.progress, subject: s.id)
                    let concepts = reports.filter { model.engine.subject(ofConcept: $0.id) == s.id }
                    HStack(spacing: 14) {
                        Image(systemName: s.icon).font(.title2.weight(.bold)).frame(width: 44, height: 44)
                            .background(s.gradient, in: RoundedRectangle(cornerRadius: 12))
                        VStack(alignment: .leading, spacing: 4) {
                            HStack {
                                Text(s.title).font(.headline)
                                if s.id == model.subjectID { Text("current").font(.caption2.weight(.black)).padding(.horizontal, 6).padding(.vertical, 2).background(.white.opacity(0.15), in: Capsule()) }
                                Spacer()
                                Text("\(prog.done) of \(prog.total) steps").font(.caption.weight(.semibold)).foregroundStyle(Theme.dim)
                            }
                            ProgressView(value: Double(prog.done), total: Double(max(1, prog.total))).tint(Color(hex: s.color))
                            Text("\(concepts.filter { $0.answered > 0 }.count) of \(concepts.count) topics started · \(concepts.filter { $0.mastery >= 3 }.count) strong")
                                .font(.caption).foregroundStyle(Theme.dim)
                        }
                    }
                    .padding(12).background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
                }
                CertificatesSection()
                Text("Topics").font(.headline)
                ForEach(reports.sorted { courseOrder($0.id) < courseOrder($1.id) }) { r in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text(r.name).font(.headline)
                            Spacer()
                            if r.dueForReview { Text("Review due").font(.caption.weight(.bold)).foregroundStyle(Theme.good) }
                            HStack(spacing: 2) { ForEach(0..<5, id: \.self) { k in Image(systemName: k < r.mastery ? "star.fill" : "star").foregroundStyle(Theme.accent) } }
                                .accessibilityElement().accessibilityLabel("Mastery \(r.mastery) of 5")
                        }
                        Text(r.summary).font(.caption).foregroundStyle(Theme.dim)
                        Text(r.answered == 0 ? "Not started" : "Lessons \(r.lessonsDone)/\(r.lessonsTotal) · \(Int(r.accuracy * 100))% correct over \(r.answered) answers")
                            .font(.caption.weight(.semibold))
                    }
                    .padding(12).background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
                }
                if model.entitlements.purchasesAvailable {
                    Text("Purchases").font(.headline)
                    if model.entitled { Label("Every course, world and track unlocked. Thank you!", systemImage: "checkmark.seal.fill").foregroundStyle(Theme.good) }
                    else {
                        Text("One world is free: World 1 of whichever of the \(model.curriculum.subjects.count) courses (\(model.curriculum.subjects.map(\.title).joined(separator: ", "))) is started first, with its race tracks. One purchase unlocks every world in every course and \(Courses.all.filter { !$0.practice }.count - Courses.lessonCourses.count) more race tracks, now and in future updates. No subscriptions, no ads, nothing else to buy.")
                        BigButton(title: "Unlock everything" + (model.entitlements.priceText.map { " · \($0)" } ?? ""), systemImage: "lock.open.fill", id: "parent.buy") {
                            Task { await model.buyEverything() }
                        }
                        .disabled(model.buying)
                        if let m = model.storeMessage { Text(m).font(.subheadline.weight(.semibold)).foregroundStyle(Theme.accent) }
                    }
                    Button("Restore purchases") { Task { await model.entitlements.restore() } }.foregroundStyle(Theme.sky)
                }
                PlayersSection()
                ReminderSection()
                PlayLimitSection()
                StartOverSection()
                Text("Privacy").font(.headline)
                Text("Formula Labs Education keeps everything on this device. No accounts, no ads, no tracking, and no data is sent anywhere.")
                    .font(.callout)
                if let url = model.privacyPolicyURL {
                    Link("Read the full privacy policy", destination: url).foregroundStyle(Theme.sky)
                }
            }
            .padding(24).frame(maxWidth: 760).frame(maxWidth: .infinity)
        }
        .background(AppBackdrop()).foregroundStyle(.white)
    }

    private func stat(_ v: String, _ l: String) -> some View {
        VStack(alignment: .leading) { Text(v).titleFont(26); Text(l).font(.caption).foregroundStyle(Theme.dim) }
    }

    /// Topics listed course by course, in the courses' order.
    private func courseOrder(_ concept: String) -> Int {
        let s = model.engine.subject(ofConcept: concept)
        return model.curriculum.subjects.firstIndex { $0.id == s } ?? 0
    }
}

// MARK: root

/// The app's root: onboarding on first run, then the path with everything reachable from it.
public struct RootView: View {
    @Environment(AppModel.self) private var model
    public init() {}

    public var body: some View {
        @Bindable var m = model
        NavigationStack(path: $m.path) {
            Group { if model.progress.onboarded { PathView() } else { OnboardingView() } }
                .appDestinations()
        }
        // the daily limit only shows on the map, between activities, never mid-lesson or mid-race
        .overlay { if model.timeUp && model.path.isEmpty && model.progress.onboarded && !model.choosingPlayer { BreakView().transition(.opacity) } }
        .overlay { if model.choosingPlayer { PlayerPickerView().transition(.opacity) } }
        .animation(.easeOut(duration: 0.2), value: model.choosingPlayer)
        .animation(.easeOut(duration: 0.3), value: model.timeUp)
        .preferredColorScheme(.dark)
        .tint(Theme.accent)
        #if os(iOS)
        .statusBarHidden(true)
        .persistentSystemOverlays(.hidden)
        #endif
        .modifier(LargeScreenReader())
    }
}

/// Every screen the navigation stack can open, shared by the app's root and the Challenge.
struct AppDestinations: ViewModifier {
    @Environment(AppModel.self) private var model
    func body(content: Content) -> some View {
        content.navigationDestination(for: Route.self) { r in
            switch r {
            case .lesson(let id): LessonView(nodeID: id).modifier(LessonTextSize(larger: model.progress.largeText == true))
            case .race(let id): RaceNodeView(nodeID: id, trackID: model.curriculum.node(id)?.race?.track ?? Courses.dragStrip)
            case .freeRace(let t): RaceNodeView(nodeID: nil, trackID: t)
            case .weekly(let t): RaceNodeView(nodeID: nil, trackID: t, weekly: true)
            case .review(let c): ReviewView(concept: c).modifier(LessonTextSize(larger: model.progress.largeText == true))
            case .warmUp: WarmUpView().modifier(LessonTextSize(larger: model.progress.largeText == true))
            case .puzzle: PuzzleView().modifier(LessonTextSize(larger: model.progress.largeText == true))
            case .sprint: SprintView()
            case .mistakes: MistakesView().modifier(LessonTextSize(larger: model.progress.largeText == true))
            case .garage: GarageView()
            case .courses: CoursesScreen()
            case .unlock: UnlockView()
            case .lab: LabView()
            case .experiments: ExperimentsView()
            case .challengeExperiment: ExperimentsView(challenge: true)
            case .formulaBook: FormulaBookView()
            case .badges: BadgesView()
            case .settings: SettingsView()
            case .parent: ParentDashboardView()
            }
        }
    }
}

extension View {
    func appDestinations() -> some View { modifier(AppDestinations()) }
}

/// Parent dashboard: an optional daily play limit. It is checked between activities, so a lesson
/// or race in progress always finishes.
struct PlayLimitSection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let limit = model.progress.dailyLimitMinutes
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Label("Daily play limit", systemImage: "hourglass").font(.headline)
                Spacer()
                Picker("Daily play limit", selection: Binding(get: { limit ?? 0 }, set: { v in model.update { $0.dailyLimitMinutes = v == 0 ? nil : v } })) {
                    Text("Off").tag(0)
                    ForEach(ProgressEngine.dailyLimits, id: \.self) { Text("\($0) min").tag($0) }
                }
                .labelsHidden().accessibilityIdentifier("parent.limit")
            }
            if let left = model.engine.minutesLeft(model.progress, now: model.now) {
                HStack {
                    Text(left > 0 ? "\(Int(left.rounded(.up))) minutes left today" : "Today's time is used up")
                        .font(.subheadline.weight(.bold)).foregroundStyle(left > 0 ? Theme.good : Theme.accent)
                    Spacer()
                    Button("+\(ProgressEngine.extraTimeStep) min today") { model.update { model.engine.grantExtraTime(&$0, now: model.now) } }
                        .font(.subheadline.weight(.bold)).foregroundStyle(Theme.sky).accessibilityIdentifier("parent.extraTime")
                }
                .accessibilityElement(children: .contain)
            }
            Text("When the time is used up, the child sees a friendly break screen on the map. A lesson or race that's under way always finishes first. Each player has their own limit.")
                .font(.caption).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
    }
}

/// Shown over the map once today's play limit is used up: what was done today, when to come back,
/// and (behind the parental gate) more time or the settings.
struct BreakView: View {
    @Environment(AppModel.self) private var model
    @StateObject private var gate = Local<GateFor?>(nil)
    enum GateFor: String, Identifiable { case extra, settings; var id: String { rawValue } }

    var body: some View {
        let p = model.progress, e = model.engine
        CenteredScroll {
            VStack(spacing: 18) {
                Image(systemName: "moon.zzz.fill").font(.system(size: 56)).foregroundStyle(Theme.accent).accessibilityHidden(true)
                Text("Time for a break!").titleFont(34).accessibilityIdentifier("break.title")
                Text("That's today's racing time used up. Your progress is saved, and tomorrow brings a fresh \(p.dailyLimitMinutes ?? 0) minutes.")
                    .font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).frame(maxWidth: 560)
                HStack(spacing: 10) {
                    tile("\(e.xpToday(p, now: model.now))", "XP today", "star.fill")
                    tile("\(e.currentStreak(p, now: model.now))", "day streak", "flame.fill")
                }
                Text("Away from the screen: spot something moving and guess its speed. How could you check?")
                    .font(.headline).foregroundStyle(Theme.dim).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).frame(maxWidth: 520)
                VStack(spacing: 10) {
                    if model.roster.players.count > 1 {
                        Button { model.choosingPlayer = true } label: { Label("Switch player", systemImage: "person.2.fill").font(.headline) }
                            .foregroundStyle(Theme.sky).accessibilityIdentifier("break.switch")
                    }
                    HStack(spacing: 18) {
                        Button("Grown-ups: \(ProgressEngine.extraTimeStep) more minutes") { gate.value = .extra }
                            .accessibilityIdentifier("break.extra")
                        Button("Settings") { gate.value = .settings }.accessibilityIdentifier("break.settings")
                    }
                    .font(.subheadline.weight(.bold)).foregroundStyle(Theme.dim)
                }
            }
            .padding(28)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AppBackdrop()).foregroundStyle(.white)
        .sheet(item: $gate.value) { why in
            ParentGateView {
                gate.value = nil
                switch why {
                case .extra: model.update { model.engine.grantExtraTime(&$0, now: model.now) }
                case .settings: DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { model.open(.parent) }
                }
            } onCancel: { gate.value = nil }
        }
        .accessibilityElement(children: .contain)
    }

    private func tile(_ n: String, _ label: String, _ icon: String) -> some View {
        VStack(spacing: 4) {
            Label(n, systemImage: icon).font(.system(.title, design: .rounded).weight(.black)).foregroundStyle(Theme.accent)
            Text(label).font(.caption.weight(.bold)).foregroundStyle(Theme.dim)
        }
        .padding(.horizontal, 18).padding(.vertical, 10).background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
        .accessibilityElement(children: .combine)
    }
}
