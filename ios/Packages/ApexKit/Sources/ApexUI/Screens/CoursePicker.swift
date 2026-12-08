import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// A slowly drifting backdrop: soft glows in a course's colours over faint graph paper.
struct CourseBackdrop: View {
    var colors: [Color]
    var grid = true
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.periodic(from: .now, by: reduceMotion ? 3600 : 1.0 / 15)) { tl in
            Canvas { ctx, size in
                let t = reduceMotion ? 40 : tl.date.timeIntervalSinceReferenceDate
                ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Theme.bg))
                // glows
                for (k, c) in colors.enumerated() {
                    let ph = Double(k) * 2.1
                    let x = size.width * (0.25 + 0.5 * (0.5 + 0.5 * sin(t * 0.07 + ph)))
                    let y = size.height * (0.2 + 0.6 * (0.5 + 0.5 * cos(t * 0.05 + ph * 1.3)))
                    let r = max(size.width, size.height) * 0.42
                    ctx.fill(Path(ellipseIn: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2)),
                             with: .radialGradient(Gradient(colors: [c.opacity(0.28), c.opacity(0)]), center: CGPoint(x: x, y: y), startRadius: 0, endRadius: r))
                }
                guard grid else { return }
                // graph paper, drifting slowly
                let step: CGFloat = 36, off = CGFloat((t * 4).truncatingRemainder(dividingBy: Double(step)))
                var lines = Path()
                var x = -step + off
                while x < size.width { lines.move(to: CGPoint(x: x, y: 0)); lines.addLine(to: CGPoint(x: x, y: size.height)); x += step }
                var y = -step + off
                while y < size.height { lines.move(to: CGPoint(x: 0, y: y)); lines.addLine(to: CGPoint(x: size.width, y: y)); y += step }
                ctx.stroke(lines, with: .color(.white.opacity(0.035)), lineWidth: 1)
            }
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}

/// The backdrop in the colours of a course: the given one, or the player's current course.
struct AppBackdrop: View {
    @Environment(AppModel.self) private var model
    var subjectID: String?
    var body: some View {
        let s = subjectID.flatMap { model.curriculum.subject($0) } ?? model.subject
        CourseBackdrop(colors: s.map { [Color(hex: $0.color), Color(hex: $0.color2)] } ?? [Theme.accent, Theme.sky])
    }
}

/// The colours of the course a screen belongs to, for accents inside lessons.
struct CourseTintKey: EnvironmentKey { static let defaultValue: [Color] = [Theme.accent, Color(hex: "#ff8a1a")] }
extension EnvironmentValues {
    var courseTint: [Color] {
        get { self[CourseTintKey.self] }
        set { self[CourseTintKey.self] = newValue }
    }
}

extension Curriculum.Subject {
    var colors: [Color] { [Color(hex: color), Color(hex: color2)] }

    var gradient: LinearGradient {
        LinearGradient(colors: [Color(hex: color), Color(hex: color2)], startPoint: .topLeading, endPoint: .bottomTrailing)
    }
}

/// One course on the picker: a bright gradient card with its icon, level, ages and progress.
struct CourseCard: View {
    let subject: Curriculum.Subject
    let done: Int, total: Int
    let selected: Bool
    /// "First world free", "Your free world" or "Unlock to play"; nil with the purchase.
    let freeNote: String?
    @Environment(\.isLarge) private var large

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top) {
                ZStack {
                    Circle().fill(.white.opacity(0.22)).frame(width: 48, height: 48)
                    Image(systemName: subject.icon).font(.system(size: 23, weight: .black)).foregroundStyle(.white)
                }
                Spacer()
                if selected {
                    Image(systemName: "checkmark.circle.fill").font(.title2).foregroundStyle(.white)
                        .accessibilityHidden(true)
                }
            }
            Text(subject.title).titleFont(large ? 28 : 19).foregroundStyle(.white).lineLimit(2).minimumScaleFactor(0.75)
                .fixedSize(horizontal: false, vertical: true)
            Text(subject.subtitle).font((large ? Font.headline : .footnote).weight(.semibold)).foregroundStyle(.white.opacity(0.85))
                .fixedSize(horizontal: false, vertical: true)
            if large {
                Text(subject.blurb).font(.subheadline).foregroundStyle(.white.opacity(0.85)).fixedSize(horizontal: false, vertical: true).padding(.top, 4)
            }
            Spacer(minLength: 0)
            HStack(spacing: 6) {
                ForEach(1...3, id: \.self) { k in
                    Capsule().fill(.white.opacity(k <= subject.level ? 0.95 : 0.3)).frame(width: 11, height: 6)
                }
                Text(subject.ages).font(.caption.weight(.heavy)).foregroundStyle(.white.opacity(0.9)).padding(.leading, 2)
                    .lineLimit(1).minimumScaleFactor(0.8)
            }
            // progress
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(.black.opacity(0.25))
                    Capsule().fill(.white).frame(width: total == 0 ? 0 : g.size.width * CGFloat(done) / CGFloat(total))
                }
            }
            .frame(height: 7)
            Text(done == 0 ? (freeNote ?? "\(total) steps") : "\(done) of \(total) done")
                .font(.caption.weight(.bold)).foregroundStyle(.white.opacity(0.9))
        }
        .padding(large ? 20 : 14)
        .frame(maxWidth: .infinity, minHeight: large ? 400 : 220, alignment: .topLeading)
        .background {
            ZStack {
                RoundedRectangle(cornerRadius: 24).fill(subject.gradient)
                // big faint icon as a watermark
                Image(systemName: subject.icon).font(.system(size: 120, weight: .black)).foregroundStyle(.white.opacity(0.08))
                    .offset(x: 50, y: 40)
            }
            .clipShape(RoundedRectangle(cornerRadius: 24))
        }
        .overlay(RoundedRectangle(cornerRadius: 24).stroke(.white, lineWidth: selected ? 4 : 0))
        .shadow(color: Color(hex: subject.color2).opacity(0.45), radius: 14, y: 8)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(subject.title). \(subject.subtitle). \(subject.ages). \(done) of \(total) done\(freeNote.map { ". \($0)" } ?? "")\(selected ? ", current course" : "")")
        .accessibilityAddTraits(.isButton)
    }
}

/// The four courses side by side (two by two when narrow). Tapping one picks it.
struct CourseGrid: View {
    @Environment(AppModel.self) private var model
    let onPick: (Curriculum.Subject) -> Void
    @StateObject private var appeared = Local(false)
    @Environment(\.horizontalSizeClass) private var hClass
    @Environment(\.verticalSizeClass) private var vClass

    var body: some View {
        // four across whenever there's the width (any sideways phone, any iPad); two by two otherwise
        let cols = hClass == .compact && vClass == .regular ? 2 : 4
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(minimum: 120), spacing: 12), count: cols), spacing: 12) {
            ForEach(Array(model.curriculum.subjects.enumerated()), id: \.element.id) { k, s in
                let prog = model.engine.subjectProgress(model.progress, subject: s.id)
                Button { Feedback.play(.unlock); onPick(s) } label: {
                    CourseCard(subject: s, done: prog.done, total: prog.total,
                               selected: model.progress.subjectID != nil && model.subjectID == s.id, freeNote: model.freeNote(s))
                }
                .buttonStyle(PressableStyle())
                .accessibilityIdentifier("course.\(s.id)")
                .opacity(appeared.value ? 1 : 0)
                .offset(y: appeared.value ? 0 : 30)
                .animation(.spring(response: 0.5, dampingFraction: 0.75).delay(0.06 * Double(k)), value: appeared.value)
            }
        }
        .onAppear { appeared.value = true }
    }
}

/// Shrinks a little while pressed.
struct PressableStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.7), value: configuration.isPressed)
    }
}

/// The course picker reached from the path's course button.
struct CoursesScreen: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        VStack(spacing: 14) {
            HStack {
                Button { model.popToPath() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Close").accessibilityIdentifier("courses.close")
                Spacer()
                Text("Choose your course").titleFont(26)
                Spacer()
                Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).hidden()
            }
            CenteredScroll {
                VStack(spacing: 6) {
                    CourseGrid { s in
                        model.update { $0.subjectID = s.id }
                        model.popToPath()
                    }
                    .padding(.vertical, 10).padding(.horizontal, 4)
                    Text("Your progress in every course is kept, so you can switch any time.")
                        .font(.footnote).foregroundStyle(Theme.dim).padding(.top, 6)
                    if let note = FreeWorldNote.text(model) {
                        Text(note).font(.footnote.weight(.semibold)).foregroundStyle(Theme.accent).multilineTextAlignment(.center)
                            .accessibilityIdentifier("courses.freeNote")
                    }
                }
            }
            .scrollClipDisabled()
        }
        .padding(.horizontal, 24).padding(.vertical, 14)
        .frame(maxWidth: 1100).frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(CourseBackdrop(colors: model.curriculum.subjects.map { Color(hex: $0.color) }))
        .foregroundStyle(.white)
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }
}

/// One line explaining the free world, under the course picker.
enum FreeWorldNote {
    @MainActor static func text(_ model: AppModel) -> String? {
        guard !model.entitled, !model.isPlayground else { return nil }
        if let c = model.freeCourse { return "Your free world is World 1 of \(c.title). The full game unlocks every course." }
        return "One world is free: World 1 of the course where you finish your first lesson. The full game unlocks every course."
    }
}
