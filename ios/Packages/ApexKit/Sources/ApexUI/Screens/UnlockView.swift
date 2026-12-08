import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// What the one purchase unlocks, with the App Store price. The button opens Apple's payment sheet,
/// where Apple asks for Face ID or the password, or sends an Ask to Buy request to a parent.
struct UnlockView: View {
    @Environment(AppModel.self) private var model

    private var paidWorlds: [Curriculum.World] { model.curriculum.worlds.filter { !model.worldOpen($0) } }
    private var paidLessons: Int { paidWorlds.reduce(0) { $0 + $1.units.flatMap(\.nodes).filter { $0.kind == .lesson }.count } }
    private var paidTracks: Int { Courses.all.filter { !$0.practice && !Courses.lessonCourses.contains($0.id) }.count }

    var body: some View {
        CenteredScroll {
            VStack(spacing: 18) {
                HStack {
                    Button { model.path.removeLast() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                        .accessibilityLabel("Close").accessibilityIdentifier("unlock.close")
                    Spacer()
                }
                if model.entitled {
                    Image(systemName: "checkmark.seal.fill").font(.system(size: 64)).foregroundStyle(Theme.good)
                    Text("Everything is unlocked").titleFont(30).accessibilityIdentifier("unlock.done")
                    Text("Every world in every course and every race track. Thank you!").font(.title3).multilineTextAlignment(.center)
                    BigButton(title: "Back to racing", systemImage: "flag.checkered", id: "unlock.back") { model.popToPath() }
                } else {
                    Text("Unlock everything").titleFont(32).accessibilityIdentifier("unlock.title")
                    Text("One purchase opens the whole game, for every child on your Family Sharing.")
                        .font(.headline).foregroundStyle(Theme.dim).multilineTextAlignment(.center)
                    HStack(spacing: 12) {
                        tile("\(paidWorlds.count)", "more worlds", "globe.americas.fill", Theme.sky)
                        tile("\(paidLessons)", "more lessons", "book.fill", Theme.accent)
                        tile("\(paidTracks)", "more race tracks", "flag.checkered", Theme.good)
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        ForEach(model.curriculum.subjects) { s in
                            let n = model.curriculum.worlds(in: s.id).filter { !model.worldOpen($0) }.count
                            if n > 0 {
                                Label("\(s.title): \(n) more world\(n == 1 ? "" : "s")", systemImage: s.icon)
                                    .font(.subheadline.weight(.semibold))
                            }
                        }
                    }
                    .padding(14).frame(maxWidth: .infinity, alignment: .leading)
                    .background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 16))
                    BigButton(title: "Unlock everything" + (model.entitlements.priceText.map { " · \($0)" } ?? ""), systemImage: "lock.open.fill", id: "unlock.buy") {
                        model.storeMessage = nil
                        Task { await model.buyEverything() }
                    }
                    .disabled(model.buying || !model.entitlements.purchasesAvailable)
                    .opacity(model.buying ? 0.6 : 1)
                    if !model.entitlements.purchasesAvailable {
                        Text("Purchases are turned off on this device (Screen Time).").font(.footnote).foregroundStyle(Theme.dim)
                    }
                    if let m = model.storeMessage {
                        Label(m, systemImage: "info.circle.fill").font(.subheadline.weight(.semibold)).foregroundStyle(Theme.accent)
                            .multilineTextAlignment(.center).accessibilityIdentifier("unlock.message")
                    }
                    Text("A one-time purchase through the App Store. A grown-up approves it with their Apple ID, or with Ask to Buy in Family Sharing. No subscriptions, no ads.")
                        .font(.footnote).foregroundStyle(Theme.dim).multilineTextAlignment(.center)
                    Button("Restore purchases") {
                        Task { await model.entitlements.restore() }
                    }
                    .foregroundStyle(Theme.sky).accessibilityIdentifier("unlock.restore")
                }
            }
            .padding(24).frame(maxWidth: 620).frame(maxWidth: .infinity)
        }
        .background(AppBackdrop()).foregroundStyle(.white)
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }

    private func tile(_ n: String, _ label: String, _ icon: String, _ color: Color) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon).font(.title2).foregroundStyle(color)
            Text(n).titleFont(30)
            Text(label).font(.caption.weight(.semibold)).foregroundStyle(Theme.dim)
        }
        .frame(maxWidth: .infinity).padding(.vertical, 12)
        .background(Theme.card.opacity(0.85), in: RoundedRectangle(cornerRadius: 16))
    }
}
