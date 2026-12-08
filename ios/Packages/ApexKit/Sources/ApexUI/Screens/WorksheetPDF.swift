import SwiftUI
#if canImport(ApexLearn)
import ApexLearn
#endif

/// Turns a practice sheet into a printable PDF (US Letter): questions with room for working, then
/// an answer key with the explanations on its own page(s), so it can be torn off.
@MainActor
enum WorksheetPDF {
    static let page = CGSize(width: 612, height: 792)
    static let perPage = 5
    static let keyPerPage = 12

    /// Writes the PDF to a temporary file and returns its URL.
    static func make(_ s: Worksheet, playerName: String?) -> URL? {
        var items: [(Int, Curriculum.Question, String?)] = s.questions.enumerated().map { ($0.offset + 1, $0.element, nil) }
        if let c = s.challenge { items.append((items.count + 1, c.question, c.title)) }
        let qPages = stride(from: 0, to: items.count, by: perPage).map { Array(items[$0..<min($0 + perPage, items.count)]) }
        let kPages = stride(from: 0, to: items.count, by: keyPerPage).map { Array(items[$0..<min($0 + keyPerPage, items.count)]) }
        let total = qPages.count + kPages.count
        let name = "Practice sheet - \(s.courseTitle).pdf".replacingOccurrences(of: "/", with: "-")
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        var box = CGRect(origin: .zero, size: page)
        guard let ctx = CGContext(url as CFURL, mediaBox: &box, nil) else { return nil }
        var n = 0
        func draw<V: View>(_ v: V) {
            n += 1
            let r = ImageRenderer(content: v.frame(width: page.width, height: page.height).background(Color.white).environment(\.colorScheme, .light))
            r.render { _, render in
                ctx.beginPDFPage(nil)
                render(ctx)
                ctx.endPDFPage()
            }
        }
        for (i, items) in qPages.enumerated() {
            draw(QuestionsPage(sheet: s, items: items, first: i == 0, playerName: playerName, pageNumber: n + 1, total: total))
        }
        for (i, items) in kPages.enumerated() {
            draw(AnswerKeyPage(sheet: s, items: items, first: i == 0, pageNumber: n + 1, total: total))
        }
        ctx.closePDF()
        return url
    }

    struct Header: View {
        let sheet: Worksheet
        let title: String
        var body: some View {
            HStack(alignment: .firstTextBaseline) {
                Text(title).font(.system(size: 20, weight: .heavy))
                Spacer()
                Text("Formula Labs Education · \(sheet.courseTitle)").font(.system(size: 10, weight: .semibold)).foregroundStyle(.gray)
            }
        }
    }

    struct QuestionsPage: View {
        let sheet: Worksheet
        let items: [(Int, Curriculum.Question, String?)]
        let first: Bool
        let playerName: String?
        let pageNumber: Int
        let total: Int

        var body: some View {
            VStack(alignment: .leading, spacing: 14) {
                Header(sheet: sheet, title: "Practice sheet")
                if first {
                    HStack(spacing: 24) {
                        Text("Name: " + (playerName ?? "____________________"))
                        Text("Date: " + sheet.date.formatted(date: .abbreviated, time: .omitted))
                    }
                    .font(.system(size: 11))
                    Text("Show your working in the space under each question. Write units with your answers.")
                        .font(.system(size: 10)).foregroundStyle(.gray)
                }
                ForEach(items, id: \.0) { n, q, challenge in
                    VStack(alignment: .leading, spacing: 4) {
                        if let c = challenge {
                            Text("Challenge puzzle: \(c)").font(.system(size: 11, weight: .heavy)).foregroundStyle(.purple)
                        }
                        HStack(alignment: .firstTextBaseline, spacing: 6) {
                            Text("\(n).").font(.system(size: 12, weight: .heavy))
                            Text(q.prompt).font(.system(size: 12)).fixedSize(horizontal: false, vertical: true)
                        }
                        switch q.type {
                        case .choice:
                            ForEach(Array((q.choices ?? []).enumerated()), id: \.offset) { k, c in
                                Text("\(Worksheet.letter(k)).  \(c)").font(.system(size: 11)).padding(.leading, 20)
                            }
                        case .trueFalse:
                            Text("True  /  False").font(.system(size: 11)).padding(.leading, 20)
                        case .numeric:
                            Text("Answer: ______________ \(q.unit ?? "")").font(.system(size: 11)).padding(.leading, 20)
                        }
                        Spacer(minLength: 0)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .overlay(alignment: .bottom) { Rectangle().fill(Color.gray.opacity(0.35)).frame(height: 1) }
                }
                Spacer(minLength: 0)
                Text("Page \(pageNumber) of \(total)").font(.system(size: 9)).foregroundStyle(.gray).frame(maxWidth: .infinity)
            }
            .foregroundStyle(.black)
            .padding(40)
        }
    }

    struct AnswerKeyPage: View {
        let sheet: Worksheet
        let items: [(Int, Curriculum.Question, String?)]
        let first: Bool
        let pageNumber: Int
        let total: Int

        var body: some View {
            VStack(alignment: .leading, spacing: 10) {
                Header(sheet: sheet, title: first ? "Answer key" : "Answer key (continued)")
                if first { Text("For a grown-up: each answer with the working.").font(.system(size: 10)).foregroundStyle(.gray) }
                ForEach(items, id: \.0) { n, q, _ in
                    VStack(alignment: .leading, spacing: 2) {
                        Text("\(n).  \(Worksheet.answer(q))").font(.system(size: 12, weight: .heavy))
                        Text(q.explain).font(.system(size: 10)).foregroundStyle(Color(white: 0.3)).fixedSize(horizontal: false, vertical: true)
                    }
                }
                Spacer(minLength: 0)
                Text("Page \(pageNumber) of \(total)").font(.system(size: 9)).foregroundStyle(.gray).frame(maxWidth: .infinity)
            }
            .foregroundStyle(.black)
            .padding(40)
        }
    }
}

/// Parent dashboard: make a printable practice sheet for a course the child has started.
struct WorksheetSection: View {
    @Environment(AppModel.self) private var model
    @StateObject private var course = Local<String?>(nil)
    @StateObject private var sheet = Local(0)
    @StateObject private var file = Local<URL?>(nil)

    var body: some View {
        let started = model.curriculum.subjects.filter { s in model.curriculum.nodes(in: s.id).contains { $0.kind == .lesson && model.progress.nodes[$0.id]?.completed == true } }
        VStack(alignment: .leading, spacing: 10) {
            Label("Practice sheet to print", systemImage: "printer.fill").font(.headline)
            if started.isEmpty {
                Text("After the first lesson you can print a practice sheet here, with an answer key.")
                    .font(.caption).foregroundStyle(Theme.dim)
            } else {
                Text("Ten questions with new numbers from finished lessons (hardest topics first), a challenge puzzle when one fits, and an answer key on its own page. Works offline: print it or save it as a PDF.")
                    .font(.caption).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
                HStack(spacing: 10) {
                    if started.count > 1 {
                        Picker("Course", selection: Binding(get: { course.value ?? started[0].id }, set: { course.value = $0; file.value = nil })) {
                            ForEach(started) { Text($0.title).tag($0.id) }
                        }
                        .pickerStyle(.menu)
                    }
                    Button {
                        let id = course.value ?? started[0].id
                        if let s = model.engine.worksheet(model.progress, subject: id, now: model.now, sheet: sheet.value) {
                            file.value = WorksheetPDF.make(s, playerName: model.hasSeveralPlayers ? model.player.name : nil)
                            sheet.value += 1
                        }
                    } label: {
                        Label(file.value == nil ? "Make a sheet" : "Make another", systemImage: "doc.badge.plus").font(.subheadline.weight(.bold))
                            .padding(.horizontal, 12).padding(.vertical, 8).background(Theme.cardHi, in: Capsule())
                    }
                    .accessibilityIdentifier("parent.makeSheet")
                    if let url = file.value {
                        ShareLink(item: url) { Label("Print or share", systemImage: "square.and.arrow.up").font(.subheadline.weight(.bold)) }
                            .foregroundStyle(Theme.sky).accessibilityIdentifier("parent.shareSheet")
                    }
                }
            }
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
    }
}
