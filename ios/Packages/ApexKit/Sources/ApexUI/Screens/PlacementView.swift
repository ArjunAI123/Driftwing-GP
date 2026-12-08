import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// "Not sure where to start?": age, six quick questions, then a suggested course to start.
struct PlacementView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    /// Called with the chosen course id, or nil to go back to the course list.
    let onDone: (String?) -> Void
    @StateObject private var age = Local<Placement.Age?>(nil)
    @StateObject private var index = Local(0)
    @StateObject private var right = Local<Set<String>>([])
    @StateObject private var picked = Local<Int?>(nil)

    var body: some View {
        VStack(spacing: 16) {
            HStack {
                Button { onDone(nil) } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                    .accessibilityLabel("Back to all courses").accessibilityIdentifier("placement.close")
                ProgressBar(value: age.value == nil ? 0 : Double(index.value) / Double(Placement.questions.count))
                Text("Find your course").font(.headline.weight(.heavy)).foregroundStyle(Theme.accent).fixedSize()
            }
            CenteredScroll {
                VStack(spacing: 16) {
                    if age.value == nil { agePage }
                    else if index.value < Placement.questions.count { question(Placement.questions[index.value]) }
                    else { result }
                }
                .frame(maxWidth: 680).frame(maxWidth: .infinity)
            }
        }
        .padding(20)
    }

    private var agePage: some View {
        VStack(spacing: 14) {
            Text("How old are you?").titleFont(large ? 40 : 28)
            Text("Then six quick questions. It's fine to guess: this just picks where to start.").font(.headline).foregroundStyle(Theme.dim).multilineTextAlignment(.center)
            HStack(spacing: 12) {
                ForEach(Placement.Age.allCases, id: \.self) { a in
                    BigButton(title: a.rawValue, color: Theme.sky, id: "placement.age.\(a.rawValue)") { age.value = a }
                }
            }
        }
    }

    private func question(_ q: Placement.Question) -> some View {
        VStack(spacing: 14) {
            Text("Question \(index.value + 1) of \(Placement.questions.count)").font(.caption.weight(.black)).foregroundStyle(Theme.dim)
            Text(q.prompt).font(.title2.weight(.bold)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                .accessibilityIdentifier("placement.prompt")
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                ForEach(Array(q.choices.enumerated()), id: \.offset) { k, c in
                    Button { choose(q, k) } label: {
                        Text(c).font(.title3.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 54)
                            .background(tint(q, k), in: RoundedRectangle(cornerRadius: 16))
                            .overlay(RoundedRectangle(cornerRadius: 16).stroke(.white.opacity(0.1), lineWidth: 1))
                    }
                    .buttonStyle(.plain).disabled(picked.value != nil).accessibilityIdentifier("placement.choice.\(k)")
                }
            }
            Button("I don't know yet") { choose(q, -1) }.foregroundStyle(Theme.sky).disabled(picked.value != nil)
                .accessibilityIdentifier("placement.skip")
        }
    }

    private func tint(_ q: Placement.Question, _ k: Int) -> Color {
        guard let p = picked.value else { return Theme.cardHi }
        if k == q.correct { return Theme.good.opacity(0.6) }
        return k == p ? Theme.bad.opacity(0.4) : Theme.cardHi
    }

    private func choose(_ q: Placement.Question, _ k: Int) {
        picked.value = k
        if k == q.correct { right.value.insert(q.id) }
        Feedback.play(k == q.correct ? .correct : .tap)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) {
            picked.value = nil
            index.value += 1
        }
    }

    @ViewBuilder private var result: some View {
        if let a = age.value {
            let r = Placement.recommend(age: a, right: right.value)
            let s = model.curriculum.subject(r.subject)
            VStack(spacing: 14) {
                Text("We suggest").font(.headline).foregroundStyle(Theme.dim)
                if let s {
                    HStack(spacing: 12) {
                        Image(systemName: s.icon).font(.title.weight(.bold)).frame(width: 56, height: 56).background(s.gradient, in: RoundedRectangle(cornerRadius: 14))
                        VStack(alignment: .leading) {
                            Text(s.title).titleFont(28).accessibilityIdentifier("placement.result")
                            Text(s.ages).font(.subheadline).foregroundStyle(Theme.dim)
                        }
                    }
                }
                Text(r.reason).font(.title3).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
                Text("You got \(right.value.count) of \(Placement.questions.count).").font(.subheadline).foregroundStyle(Theme.dim)
                BigButton(title: "Start \(s?.title ?? "")", systemImage: "flag.checkered", id: "placement.start") { onDone(r.subject) }
                if let also = r.alsoGood.flatMap({ model.curriculum.subject($0) }) {
                    Button("Your algebra is strong too: start \(also.title) instead") { onDone(also.id) }
                        .font(.headline).foregroundStyle(Theme.sky).accessibilityIdentifier("placement.also")
                }
                Button("See all courses") { onDone(nil) }.foregroundStyle(Theme.dim)
            }
        }
    }
}
