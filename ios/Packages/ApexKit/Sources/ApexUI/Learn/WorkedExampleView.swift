import SwiftUI
#if canImport(ApexLearn)
import ApexLearn
#endif

/// "Watch it worked out": the solution replayed a beat at a time under the topic's moving diagram.
/// Each sentence appears in turn and a calculation builds up one "=" at a time; numbers that came
/// from the question are marked so the child can see where each one goes. With Reduce Motion (or
/// "Step by step") it waits for a tap between beats.
struct WorkedExampleView: View {
    let question: Curriculum.Question
    let hint: String?
    let concept: String?
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @StateObject private var shown = Local(0)
    @StateObject private var playing = Local(true)
    @StateObject private var run = Local(0)

    private var steps: [WorkedStep] { WorkedSteps.steps(hint: hint, explain: question.explain) }
    private var beats: Int { steps.reduce(0) { $0 + $1.parts.count } }
    private var given: Set<String> { WorkedSteps.numbers(in: question.prompt) }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    HStack {
                        Label("Watch it worked out", systemImage: "play.rectangle.fill").font(.headline).foregroundStyle(Theme.sky)
                        Spacer()
                        Button("Done") { Narrator.shared.stop(); dismiss() }.font(.headline).foregroundStyle(Theme.sky)
                            .accessibilityIdentifier("worked.done")
                    }
                    Text(question.prompt).font(.title3.weight(.bold)).fixedSize(horizontal: false, vertical: true)
                    if let c = concept, let kind = DiagramKind.forConcept(c) {
                        ConceptDiagram(kind: kind, tint: [Theme.sky, Theme.accent], height: 110).accessibilityHidden(true)
                    }
                    if !given.isEmpty {
                        HStack(spacing: 6) {
                            Text("From the question:").font(.caption.weight(.bold)).foregroundStyle(Theme.dim)
                            ForEach(given.sorted { (Double($0.replacingOccurrences(of: ",", with: "")) ?? 0) < (Double($1.replacingOccurrences(of: ",", with: "")) ?? 0) }, id: \.self) {
                                Text($0).font(.caption.weight(.black)).foregroundStyle(.black).padding(.horizontal, 7).padding(.vertical, 3).background(Theme.accent, in: Capsule())
                            }
                        }
                        .accessibilityElement(children: .combine)
                    }
                    stepsList
                    controls.id("controls")
                }
                .padding(24).frame(maxWidth: 680).frame(maxWidth: .infinity)
            }
            .onChange(of: shown.value) { _, _ in withAnimation { proxy.scrollTo("controls", anchor: .bottom) } }
        }
        .background(AppBackdrop()).foregroundStyle(.white)
        .preferredColorScheme(.dark)
        .task(id: run.value) { await play() }
        .onAppear { if reduceMotion { playing.value = false; shown.value = max(shown.value, 1) } }
    }

    private var stepsList: some View {
        var seen = 0
        return VStack(alignment: .leading, spacing: 12) {
            ForEach(Array(steps.enumerated()), id: \.offset) { i, step in
                let start = seen
                let _ = (seen += step.parts.count)
                if shown.value > start {
                    HStack(alignment: .firstTextBaseline, spacing: 10) {
                        Text("\(i + 1)").font(.caption.weight(.black)).foregroundStyle(.black)
                            .frame(width: 22, height: 22).background(step.isWorking ? Theme.sky : Theme.dim, in: Circle())
                        WrapLine(parts: Array(step.parts.prefix(shown.value - start)), given: given, working: step.isWorking)
                    }
                    .transition(.opacity.combined(with: .move(edge: .bottom)))
                    .accessibilityElement(children: .combine)
                    .accessibilityIdentifier("worked.step.\(i)")
                }
            }
        }
        .animation(.easeOut(duration: 0.35), value: shown.value)
    }

    private var controls: some View {
        HStack(spacing: 12) {
            if shown.value < beats {
                Button { shown.value += 1; speakLatest() } label: {
                    Label("Next step", systemImage: "forward.frame.fill").font(.headline)
                        .padding(.horizontal, 16).padding(.vertical, 10).background(Theme.cardHi, in: Capsule())
                }
                .accessibilityIdentifier("worked.next")
                if !reduceMotion {
                    Button { playing.value.toggle(); if playing.value { run.value += 1 } } label: {
                        Label(playing.value ? "Pause" : "Play", systemImage: playing.value ? "pause.fill" : "play.fill").font(.headline)
                    }
                    .foregroundStyle(Theme.sky)
                }
            } else {
                Label("That's the whole answer.", systemImage: "checkmark.circle.fill").font(.headline).foregroundStyle(Theme.good)
                Spacer()
                Button { shown.value = 0; playing.value = !reduceMotion; run.value += 1 } label: {
                    Label("Watch again", systemImage: "arrow.counterclockwise").font(.headline)
                }
                .foregroundStyle(Theme.sky).accessibilityIdentifier("worked.again")
            }
        }
    }

    /// Reveals a beat every 1.3 s (a sentence's first beat waits a little longer) while playing.
    private func play() async {
        try? await Task.sleep(for: .milliseconds(500))
        while playing.value && shown.value < beats && !Task.isCancelled {
            shown.value += 1
            try? await Task.sleep(for: .milliseconds(1300))
        }
    }

    private func speakLatest() {
        var seen = 0
        for s in steps {
            if shown.value <= seen + s.parts.count { Announce.say(s.parts[shown.value - seen - 1]); return }
            seen += s.parts.count
        }
    }
}

/// One step's revealed pieces on a line that wraps, with the question's numbers marked.
private struct WrapLine: View {
    let parts: [String]
    let given: Set<String>
    let working: Bool

    var body: some View {
        parts.enumerated().reduce(Text("")) { acc, item in
            let (k, part) = item
            return acc + (k > 0 ? Text("  ") : Text("")) + styled(part, last: k == parts.count - 1 && working && k > 0)
        }
        .font(working ? .system(.title3, design: .rounded).weight(.semibold) : .body)
        .fixedSize(horizontal: false, vertical: true)
    }

    /// Words that are numbers from the question in yellow; the newest result of a calculation in green.
    private func styled(_ s: String, last: Bool) -> Text {
        s.split(separator: " ", omittingEmptySubsequences: false).enumerated().reduce(Text("")) { acc, item in
            let (i, w) = item
            let core = w.trimmingCharacters(in: CharacterSet(charactersIn: ".,:;()²"))
            var t = Text(String(w))
            if given.contains(core) { t = t.foregroundColor(Theme.accent).bold() }
            else if last, core.first?.isNumber == true { t = t.foregroundColor(Theme.good).bold() }
            return acc + (i > 0 ? Text(" ") : Text("")) + t
        }
    }
}
