import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The Formula Book: every formula from the lessons you've finished in the current course, world by
/// world, so there's one place to look things up. Lessons still to do show as empty pages.
struct FormulaBookView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    @Environment(\.verticalSizeClass) private var vClass
    private var short: Bool { vClass == .compact }
    @StateObject private var tab = Local(0)
    @StateObject private var search = Local("")
    @StateObject private var trying = Local<Explorer?>(nil)
    @StateObject private var tryColor = Local(Theme.accent)

    /// One page of the book: a lesson's formulas (or, for lessons without one, the idea in a sentence).
    struct Page: Identifiable {
        let id: String
        let title: String
        let concept: String
        let formulas: [String]
        let example: String?
        let summary: String?
        let done: Bool
    }

    static func pages(_ c: Curriculum, world: Curriculum.World, progress: PlayerProgress) -> [Page] {
        world.units.flatMap(\.nodes).compactMap { n in
            guard let l = n.lesson else { return nil }
            // a card's formula can hold two forms side by side ("a = b    b = a"): give each its own line
            let formulas = l.cards.compactMap(\.formula).flatMap { f in
                f.components(separatedBy: "   ").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
            }
            return Page(id: n.id, title: n.title, concept: l.concept, formulas: formulas,
                        example: l.cards.compactMap(\.example).first,
                        summary: formulas.isEmpty ? c.concept(l.concept)?.summary : nil,
                        done: progress.nodes[n.id]?.completed == true)
        }
    }

    var body: some View {
        let worlds = model.curriculum.worlds(in: model.subjectID)
        let all = worlds.flatMap { Self.pages(model.curriculum, world: $0, progress: model.progress) }
        let found = all.filter(\.done).count
        CenteredScroll {
            VStack(alignment: .leading, spacing: short ? 12 : 20) {
                HStack {
                    Button { model.path.removeLast() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                        .accessibilityLabel("Close").accessibilityIdentifier("book.close")
                    Spacer()
                    Label("Formula Book", systemImage: "book.closed.fill").titleFont(large ? 40 : short ? 24 : 30)
                    Spacer()
                    Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).hidden()
                }
                Picker("Show", selection: $tab.value) {
                    Text("Formulas").tag(0)
                    Text("Glossary").tag(1)
                }
                .pickerStyle(.segmented).accessibilityIdentifier("book.tab")
                if tab.value == 1 { glossary } else {
                VStack(alignment: .leading, spacing: 6) {
                    Text(found == 0 ? "Finish a lesson to write its first page." : "\(found) of \(all.count) pages written in \(model.subject?.title ?? "this course").")
                        .font(.headline).foregroundStyle(Theme.dim)
                    ProgressView(value: Double(found), total: Double(max(1, all.count))).tint(Theme.accent)
                }
                .accessibilityElement(children: .combine).accessibilityIdentifier("book.count")
                ForEach(worlds) { w in
                    let pages = Self.pages(model.curriculum, world: w, progress: model.progress)
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 8) {
                            Circle().fill(Color(hex: w.color)).frame(width: 12, height: 12)
                            Text(w.title).titleFont(large ? 28 : 22).foregroundStyle(Color(hex: w.color))
                            Spacer()
                            Text("\(pages.filter(\.done).count)/\(pages.count)").font(.subheadline.weight(.heavy)).foregroundStyle(Theme.dim)
                        }
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: large ? 320 : 280), spacing: 12)], spacing: 12) {
                            ForEach(pages) { page($0, color: Color(hex: w.color)) }
                        }
                    }
                }
                }
            }
            .padding(short ? 14 : 24)
            .frame(maxWidth: large ? 1100 : 860)
        }
        .background(AppBackdrop())
        .foregroundStyle(.white)
        .sheet(item: $trying.value) { ExplorerView(explorer: $0, color: tryColor.value) }
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    /// Every topic in the course in path order, with its one-line meaning; search covers all courses.
    static func glossary(_ c: Curriculum, subject: String, search: String) -> [Curriculum.Concept] {
        let q = search.trimmingCharacters(in: .whitespaces).lowercased()
        var order: [String] = []
        let scope = q.isEmpty ? c.nodes(in: subject) : c.subjects.flatMap { c.nodes(in: $0.id) }
        for n in scope { if let id = n.lesson?.concept, !order.contains(id) { order.append(id) } }
        return order.compactMap { c.concept($0) }.filter { q.isEmpty || $0.name.lowercased().contains(q) || $0.summary.lowercased().contains(q) }
    }

    private var glossary: some View {
        let terms = Self.glossary(model.curriculum, subject: model.subjectID, search: search.value)
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Image(systemName: "magnifyingglass").foregroundStyle(Theme.dim)
                TextField("Search every course", text: $search.value).textFieldStyle(.plain).autocorrectionDisabled()
                    .accessibilityIdentifier("book.search")
                if !search.value.isEmpty { Button { search.value = "" } label: { Image(systemName: "xmark.circle.fill") }.accessibilityLabel("Clear search") }
            }
            .padding(12).background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
            if terms.isEmpty { Text("No topic matches \"\(search.value)\".").foregroundStyle(Theme.dim) }
            ForEach(terms) { t in
                let learned = model.curriculum.lessons(for: t.id).contains { model.progress.nodes[$0.id]?.completed == true }
                HStack(alignment: .top, spacing: 10) {
                    Image(systemName: learned ? "checkmark.circle.fill" : "circle").foregroundStyle(learned ? Theme.good : Theme.dim).padding(.top, 2)
                    VStack(alignment: .leading, spacing: 3) {
                        HStack {
                            Text(t.name).font(.headline)
                            if let s = model.engine.subject(ofConcept: t.id), s != model.subjectID, let sub = model.curriculum.subject(s) {
                                Text(sub.title).font(.caption2.weight(.black)).padding(.horizontal, 6).padding(.vertical, 2).background(.white.opacity(0.12), in: Capsule())
                            }
                        }
                        Text(t.summary).font(.subheadline).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
                    }
                    Spacer(minLength: 0)
                }
                .padding(12).background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 14))
                .accessibilityElement(children: .combine)
                .accessibilityLabel("\(t.name). \(t.summary)\(learned ? ". Learned" : "")")
                .accessibilityIdentifier("glossary.\(t.id)")
            }
        }
    }

    @ViewBuilder private func page(_ p: Page, color: Color) -> some View {
        if p.done {
            VStack(alignment: .leading, spacing: 8) {
                Text(p.title).font(.headline).foregroundStyle(color)
                ForEach(p.formulas, id: \.self) { f in
                    Text(f).font(.system(large ? .title3 : .headline, design: .monospaced).weight(.bold))
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, 10).padding(.vertical, 6)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(.black.opacity(0.25), in: RoundedRectangle(cornerRadius: 10))
                }
                if let s = p.summary { Text(s).font(.subheadline).fixedSize(horizontal: false, vertical: true) }
                if let e = p.example {
                    Text(e).font(.footnote).foregroundStyle(Theme.dim).lineLimit(3)
                }
                Spacer(minLength: 0)
                HStack(spacing: 18) {
                    Button { model.open(.review(p.concept)) } label: {
                        Label("Practise", systemImage: "arrow.triangle.2.circlepath").font(.subheadline.weight(.heavy))
                    }
                    .foregroundStyle(Theme.accent).accessibilityIdentifier("book.practise.\(p.id)")
                    if let x = Explorer.forConcept(p.concept) {
                        Button { tryColor.value = color; trying.value = x } label: {
                            Label("Try it", systemImage: "slider.horizontal.3").font(.subheadline.weight(.heavy))
                        }
                        .foregroundStyle(Theme.sky).accessibilityIdentifier("book.try.\(p.id)")
                    }
                }
            }
            .padding(14).frame(maxWidth: .infinity, minHeight: 120, alignment: .topLeading)
            .background(Theme.card.opacity(0.9), in: RoundedRectangle(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(color.opacity(0.45), lineWidth: 1))
            .accessibilityElement(children: .contain).accessibilityIdentifier("book.page.\(p.id)")
        } else {
            HStack(spacing: 10) {
                Image(systemName: "lock.fill").foregroundStyle(Theme.dim)
                VStack(alignment: .leading, spacing: 2) {
                    Text(p.title).font(.headline).foregroundStyle(Theme.dim)
                    Text("Finish this lesson to write this page.").font(.footnote).foregroundStyle(Theme.dim.opacity(0.8))
                }
                Spacer(minLength: 0)
            }
            .padding(14).frame(maxWidth: .infinity, minHeight: 64, alignment: .leading)
            .background(Theme.card.opacity(0.45), in: RoundedRectangle(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(.white.opacity(0.08), style: StrokeStyle(lineWidth: 1, dash: [5, 4])))
            .accessibilityElement(children: .combine)
        }
    }
}
