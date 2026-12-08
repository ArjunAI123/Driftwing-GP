import SwiftUI
#if canImport(ApexLearn)
import ApexLearn
#endif

/// "Try it": slide the numbers in a formula and watch the working and the answer change.
struct ExplorerView: View {
    let explorer: Explorer
    let color: Color
    @Environment(\.dismiss) private var dismiss
    @StateObject private var values: Local<[String: Double]>

    init(explorer: Explorer, color: Color) {
        self.explorer = explorer; self.color = color
        _values = StateObject(wrappedValue: Local(explorer.startValues))
    }

    var body: some View {
        let env = values.value
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HStack {
                    Label("Try it", systemImage: "slider.horizontal.3").font(.headline).foregroundStyle(color)
                    Spacer()
                    Button("Done") { dismiss() }.font(.headline).foregroundStyle(Theme.sky).accessibilityIdentifier("explorer.done")
                }
                Text(explorer.title).titleFont(28)
                VStack(alignment: .leading, spacing: 4) {
                    Text(explorer.resultName.capitalized).font(.subheadline.weight(.bold)).foregroundStyle(Theme.dim)
                    Text(explorer.value(env).map { "\(Expr.format($0)) \(explorer.resultUnit)" } ?? "–")
                        .titleFont(44).foregroundStyle(color)
                        .contentTransition(.numericText()).accessibilityIdentifier("explorer.result")
                    Text(explorer.filled(env) ?? "Try a different number: this one can't be worked out.")
                        .font(.system(.headline, design: .monospaced)).fixedSize(horizontal: false, vertical: true)
                        .padding(10).frame(maxWidth: .infinity, alignment: .leading)
                        .background(.black.opacity(0.25), in: RoundedRectangle(cornerRadius: 10))
                }
                .accessibilityElement(children: .combine)
                ForEach(explorer.inputs) { inp in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text("\(inp.symbol): \(inp.name)").font(.headline)
                            Spacer()
                            Text("\(Expr.format(env[inp.symbol] ?? inp.start)) \(inp.unit)").font(.headline.monospacedDigit())
                        }
                        Slider(value: Binding(get: { values.value[inp.symbol] ?? inp.start }, set: { values.value[inp.symbol] = ($0 / inp.step).rounded() * inp.step }),
                               in: inp.range, step: inp.step)
                            .tint(color)
                            .accessibilityLabel(inp.name)
                            .accessibilityValue("\(Expr.format(env[inp.symbol] ?? inp.start)) \(inp.unit)")
                            .accessibilityIdentifier("explorer.slider.\(inp.symbol)")
                    }
                }
                Label(explorer.notice, systemImage: "lightbulb.fill")
                    .font(.callout).foregroundStyle(Theme.accent).fixedSize(horizontal: false, vertical: true)
            }
            .padding(24).frame(maxWidth: 640).frame(maxWidth: .infinity)
        }
        .background(AppBackdrop()).foregroundStyle(.white)
        .preferredColorScheme(.dark)
    }
}
