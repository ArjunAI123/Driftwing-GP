import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// Shown on the map after a world (or a whole course) is finished: a medallion for a world, a
/// certificate for a course.
struct CelebrationView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    @Environment(\.verticalSizeClass) private var vClass
    private var short: Bool { vClass == .compact }
    let celebration: AppModel.Celebration
    let onDone: () -> Void
    @StateObject private var shown = Local(false)

    var body: some View {
        ZStack {
            CenteredScroll {
                Group {
                    switch celebration {
                    case .world(let id): if let w = model.curriculum.worlds.first(where: { $0.id == id }) { worldDone(w) }
                    case .course(let id): if let s = model.curriculum.subject(id) { certificate(s) }
                    }
                }
                .padding(short ? 12 : 24)
                .scaleEffect(shown.value ? 1 : 0.85).opacity(shown.value ? 1 : 0)
                .animation(.spring(response: 0.55, dampingFraction: 0.7), value: shown.value)
            }
            Confetti()
        }
        .background(AppBackdrop())
        .foregroundStyle(.white)
        .onAppear { shown.value = true; Feedback.play(.complete) }
    }

    private func worldDone(_ w: Curriculum.World) -> some View {
        let c = Color(hex: w.color)
        let worlds = model.curriculum.worlds(in: w.subject)
        let number = (worlds.firstIndex { $0.id == w.id } ?? 0) + 1
        let next = worlds.firstIndex { $0.id == w.id }.flatMap { $0 + 1 < worlds.count ? worlds[$0 + 1] : nil }
        let lessons = w.units.flatMap(\.nodes).filter { $0.kind == .lesson }.count
        let races = w.units.flatMap(\.nodes).filter { $0.kind == .race }.count
        let size: CGFloat = large ? 200 : short ? 110 : 150
        return VStack(spacing: short ? 8 : 18) {
            ZStack {
                Circle().fill(LinearGradient(colors: [c.mix(with: .white, by: 0.25), c], startPoint: .top, endPoint: .bottom))
                    .frame(width: size, height: size).shadow(color: c.opacity(0.6), radius: 28)
                Circle().stroke(.white.opacity(0.6), lineWidth: 5).frame(width: size * 0.86, height: size * 0.86)
                VStack(spacing: -4) {
                    Text("WORLD").font(.caption.weight(.black)).tracking(2)
                    Text("\(number)").titleFont(large ? 76 : short ? 42 : 58)
                }
                .foregroundStyle(.black.opacity(0.8))
            }
            Text("World complete!").titleFont(large ? 48 : short ? 28 : 36).accessibilityIdentifier("celebration.title")
            Text(w.title).titleFont(large ? 30 : 24).foregroundStyle(c)
            Text("\(lessons) lessons and \(races) races finished.").font(.title3).foregroundStyle(Theme.dim)
            Label("A certificate for this world is in the parent dashboard", systemImage: "rosette").font(.subheadline.weight(.semibold)).foregroundStyle(Color(hex: "#ffd84d"))
            if let n = next {
                Text(model.worldOpen(n) ? "Next up: \(n.title)" : "Next up: \(n.title), part of the full game")
                    .font(.headline)
            }
            BigButton(title: next == nil ? "Back to the map" : "On to the next world", systemImage: "arrow.right", id: "celebration.done", action: onDone)
        }
        .frame(maxWidth: 560)
    }

    private func certificate(_ s: Curriculum.Subject) -> some View {
        let nodes = model.curriculum.nodes(in: s.id)
        let lessons = nodes.filter { $0.kind == .lesson }.count, races = nodes.count - lessons
        return VStack(spacing: short ? 10 : 18) {
            Text("Course complete!").titleFont(large ? 48 : short ? 28 : 36).accessibilityIdentifier("celebration.title")
            CertificateCard(heading: "This certifies that a Formula Labs Education racer completed", title: s.title,
                            details: "\(lessons) lessons · \(races) races · \(s.subtitle.lowercased())", icon: s.icon,
                            color: Color(hex: s.color), date: Date(), compact: short, large: large)
            Text("Show a grown-up! It's in the parent dashboard too.").font(short ? .subheadline : .headline).foregroundStyle(Theme.dim)
            BigButton(title: "Back to the map", systemImage: "map.fill", id: "celebration.done", action: onDone)
        }
    }
}

/// Presents the queued celebration full screen (a sheet where full screen isn't available).
struct CelebrationPresenter: ViewModifier {
    @Environment(AppModel.self) private var model
    func body(content: Content) -> some View {
        let item = Binding<AppModel.Celebration?>(get: { model.path.isEmpty ? model.celebration : nil },
                                                  set: { if $0 == nil { model.celebration = nil } })
        #if os(iOS)
        content.fullScreenCover(item: item) { c in CelebrationView(celebration: c) { model.celebration = nil }.environment(model) }
        #else
        content.sheet(item: item) { c in CelebrationView(celebration: c) { model.celebration = nil }.environment(model) }
        #endif
    }
}

/// A paper certificate: for a finished course or world, on the celebration screen and (to share)
/// in the parent dashboard.
struct CertificateCard: View {
    let heading: String
    let title: String
    let details: String
    let icon: String
    let color: Color
    let date: Date
    var compact = false
    var large = false

    var body: some View {
        VStack(spacing: compact ? 6 : 10) {
            Image(systemName: icon).font(.system(size: compact ? 28 : 40, weight: .black)).foregroundStyle(color)
            Text("CERTIFICATE OF ACHIEVEMENT").font(.caption.weight(.black)).tracking(2.5).foregroundStyle(Color(hex: "#8a6d1f"))
            Text(heading).font(.subheadline).foregroundStyle(.black.opacity(0.7)).multilineTextAlignment(.center)
            Text(title).font(Theme.title(large ? 40 : compact ? 24 : 30)).foregroundStyle(.black).multilineTextAlignment(.center)
            Text(details).font(.subheadline.weight(.semibold)).foregroundStyle(.black.opacity(0.7)).multilineTextAlignment(.center)
            Text(date.formatted(date: .long, time: .omitted)).font(.footnote.weight(.semibold)).foregroundStyle(.black.opacity(0.55)).padding(.top, 4)
        }
        .padding(.horizontal, 28).padding(.vertical, compact ? 14 : 26)
        .frame(maxWidth: 560)
        .background(LinearGradient(colors: [Color(hex: "#fffaf0"), Color(hex: "#f4e7c5")], startPoint: .top, endPoint: .bottom), in: RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color(hex: "#d4a72c"), lineWidth: 4).padding(6))
        .shadow(color: .black.opacity(0.4), radius: 20, y: 10)
        .accessibilityElement(children: .combine)
    }
}

/// The parent dashboard's certificates: every finished course and world, each shareable as a picture.
struct CertificatesSection: View {
    @Environment(AppModel.self) private var model

    struct Item: Identifiable { let id: String; let card: CertificateCard; let label: String }

    private var items: [Item] {
        let c = model.curriculum, p = model.progress
        func done(_ nodes: [Curriculum.Node]) -> Date? {
            guard !nodes.isEmpty, nodes.allSatisfy({ p.nodes[$0.id]?.completed == true }) else { return nil }
            return nodes.compactMap { p.nodes[$0.id]?.completedAt }.max() ?? Date()
        }
        var out: [Item] = []
        for s in c.subjects {
            let nodes = c.nodes(in: s.id)
            if let d = done(nodes) {
                let lessons = nodes.filter { $0.kind == .lesson }.count
                out.append(Item(id: "c:" + s.id, card: CertificateCard(heading: "This certifies that a Formula Labs Education racer completed the course",
                    title: s.title, details: "\(lessons) lessons · \(nodes.count - lessons) races · \(s.subtitle.lowercased())", icon: s.icon, color: Color(hex: s.color), date: d),
                    label: "\(s.title): course complete"))
            }
            for w in c.worlds(in: s.id) {
                let nodes = w.units.flatMap(\.nodes)
                if let d = done(nodes) {
                    let lessons = nodes.filter { $0.kind == .lesson }.count
                    out.append(Item(id: "w:" + w.id, card: CertificateCard(heading: "This certifies that a Formula Labs Education racer completed the \(s.title) world",
                        title: w.title, details: "\(lessons) lessons · \(nodes.count - lessons) races · \(w.subtitle.lowercased())", icon: s.icon, color: Color(hex: w.color), date: d),
                        label: "\(s.title), \(w.title): world complete"))
                }
            }
        }
        return out
    }

    var body: some View {
        let list = items
        if !list.isEmpty {
            VStack(alignment: .leading, spacing: 8) {
                Text("Certificates").font(.headline)
                ForEach(list) { item in
                    HStack {
                        Label(item.label, systemImage: "rosette").font(.headline).foregroundStyle(Color(hex: "#ffd84d"))
                        Spacer()
                        if let image = Self.render(item.card) {
                            ShareLink(item: image, preview: SharePreview(item.label, image: image)) {
                                Label("Share", systemImage: "square.and.arrow.up").font(.subheadline.weight(.bold))
                            }
                            .foregroundStyle(Theme.sky).accessibilityIdentifier("certificate.share.\(item.id)")
                        }
                    }
                    .padding(12).background(Color(hex: "#ffd84d").opacity(0.1), in: RoundedRectangle(cornerRadius: 14))
                }
            }
        }
    }

    /// The certificate as a picture, made on the device (nothing is uploaded).
    @MainActor static func render(_ card: CertificateCard) -> Image? {
        let r = ImageRenderer(content: card.frame(width: 560).padding(30).background(Color(hex: "#0a0e19")))
        r.scale = 2
        #if os(iOS)
        return r.uiImage.map { Image(uiImage: $0) }
        #else
        return r.nsImage.map { Image(nsImage: $0) }
        #endif
    }
}
