import SwiftUI
#if canImport(ApexCore)
import ApexCore
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The badge shelf: every badge, earned ones in colour, the rest with a ring showing how close you are.
struct BadgesView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large
    @Environment(\.verticalSizeClass) private var vClass
    private var short: Bool { vClass == .compact }

    var body: some View {
        let all = model.engine.badges(model.progress)
        CenteredScroll {
            VStack(alignment: .leading, spacing: short ? 12 : 20) {
                HStack {
                    Button { model.path.removeLast() } label: { Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                        .accessibilityLabel("Close").accessibilityIdentifier("badges.close")
                    Spacer()
                    Label("Badges", systemImage: "trophy.fill").titleFont(large ? 40 : short ? 24 : 30)
                    Spacer()
                    Image(systemName: "xmark").font(.title3.weight(.bold)).frame(width: 44, height: 44).hidden()
                }
                YourWeekCard()
                Text("\(all.filter(\.earned).count) of \(all.count) badges earned")
                    .font(.headline).foregroundStyle(Theme.dim).frame(maxWidth: .infinity)
                    .accessibilityIdentifier("badges.count")
                ForEach(Badge.Group.allCases, id: \.self) { g in
                    Text(g.rawValue).titleFont(large ? 28 : 22)
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: large ? 170 : 140), spacing: 12)], spacing: 12) {
                        ForEach(all.filter { $0.group == g }) { BadgeTile(badge: $0) }
                    }
                }
            }
            .padding(short ? 14 : 24)
            .frame(maxWidth: large ? 1100 : 860)
        }
        .background(AppBackdrop())
        .foregroundStyle(.white)
        .onAppear { model.update { model.engine.markBadgesSeen(&$0) } }
        #if os(iOS)
        .toolbar(.hidden, for: .navigationBar)
        #endif
    }
}

/// One badge: a medal-like disc and its name and goal.
struct BadgeTile: View {
    let badge: Badge
    @Environment(\.isLarge) private var large

    static func color(_ g: Badge.Group) -> Color {
        switch g { case .learning: Theme.sky; case .racing: Theme.accent; case .habits: Color(hex: "#ff7a45") }
    }

    var body: some View {
        let c = Self.color(badge.group), size: CGFloat = large ? 84 : 66
        VStack(spacing: 8) {
            BadgeDisc(badge: badge, size: size)
            Text(badge.title).font(.subheadline.weight(.heavy)).foregroundStyle(badge.earned ? .white : Theme.dim)
                .lineLimit(1).minimumScaleFactor(0.7)
            Text(badge.goal).font(.caption).foregroundStyle(Theme.dim).multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
        }
        .padding(12).frame(maxWidth: .infinity, minHeight: large ? 200 : 170)
        .background(Theme.card.opacity(badge.earned ? 0.9 : 0.5), in: RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(badge.earned ? c.opacity(0.5) : .white.opacity(0.06), lineWidth: 1))
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(badge.title). \(badge.goal) \(badge.earned ? "Earned" : "\(Int(badge.progress * 100)) percent there")")
        .accessibilityIdentifier("badge.\(badge.id)")
    }
}

/// The round badge itself: bright when earned, grey with a progress ring when not.
struct BadgeDisc: View {
    let badge: Badge
    var size: CGFloat = 66
    var body: some View {
        let c = BadgeTile.color(badge.group)
        ZStack {
            if badge.earned {
                Circle().fill(LinearGradient(colors: [c.mix(with: .white, by: 0.3), c], startPoint: .top, endPoint: .bottom))
                    .shadow(color: c.opacity(0.5), radius: 10)
                Circle().stroke(.white.opacity(0.55), lineWidth: 3).padding(5)
                Image(systemName: badge.icon).font(.system(size: size * 0.4, weight: .black)).foregroundStyle(.black.opacity(0.75))
            } else {
                Circle().fill(.white.opacity(0.06))
                Circle().stroke(.white.opacity(0.1), lineWidth: 5)
                Circle().trim(from: 0, to: badge.progress).stroke(c.opacity(0.8), style: StrokeStyle(lineWidth: 5, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                Image(systemName: badge.icon).font(.system(size: size * 0.36, weight: .bold)).foregroundStyle(.white.opacity(0.3))
            }
        }
        .frame(width: size, height: size)
    }
}

/// A short banner on the map when a badge is earned. Disappears after a few seconds.
struct BadgeBanner: View {
    @Environment(AppModel.self) private var model
    let badges: [Badge]
    var body: some View {
        if let b = badges.first {
            Button {
                model.open(.badges)
            } label: {
                HStack(spacing: 12) {
                    BadgeDisc(badge: b, size: 40)
                    VStack(alignment: .leading, spacing: 1) {
                        Text(badges.count > 1 ? "\(badges.count) new badges!" : "New badge!").font(.caption.weight(.black)).foregroundStyle(Theme.accent)
                        Text(badges.count > 1 ? badges.map(\.title).joined(separator: ", ") : b.title).font(.headline).lineLimit(1)
                    }
                    Image(systemName: "chevron.right").font(.subheadline.weight(.black)).foregroundStyle(Theme.dim)
                }
                .padding(.leading, 8).padding(.trailing, 16).padding(.vertical, 8)
                .background(Theme.card.opacity(0.96), in: Capsule())
                .overlay(Capsule().stroke(Theme.accent.opacity(0.5), lineWidth: 1))
            }
            .buttonStyle(PressableStyle())
            .accessibilityLabel(badges.count > 1 ? "\(badges.count) new badges. Show badges" : "New badge: \(b.title). Show badges")
            .accessibilityIdentifier("path.badgeBanner")
        }
    }
}

/// The player's own week: a mark for each day played (a flame when the daily goal was reached), the
/// streak and a few totals to be proud of.
struct YourWeekCard: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let p = model.progress
        let week = model.engine.activityCalendar(p, now: model.now, weeks: 1)
        let letters = ["M", "T", "W", "T", "F", "S", "S"]
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Label("Your week", systemImage: "flame.fill").font(.title3.weight(.heavy)).foregroundStyle(Color(hex: "#ff7a45"))
                Spacer()
                Text(model.streak == 1 ? "1-day streak" : "\(model.streak)-day streak").font(.headline)
                if model.engine.freezes(p) > 0 {
                    Label("\(model.engine.freezes(p))", systemImage: "snowflake").font(.headline).foregroundStyle(Theme.sky)
                        .accessibilityLabel("\(model.engine.freezes(p)) streak freezes")
                }
            }
            HStack(spacing: 8) {
                ForEach(Array(week.enumerated()), id: \.offset) { k, d in
                    VStack(spacing: 4) {
                        ZStack {
                            Circle().fill(d.goalMet ? Color(hex: "#ff7a45") : d.played ? Theme.accent : .white.opacity(d.future ? 0.03 : 0.08))
                            if d.goalMet { Image(systemName: "flame.fill").foregroundStyle(.white) }
                            else if d.played { Image(systemName: "checkmark").font(.caption.weight(.black)).foregroundStyle(.black) }
                        }
                        .frame(width: 34, height: 34)
                        .overlay(Circle().stroke(.white, lineWidth: d.day == model.engine.dayKey(model.now) ? 2 : 0))
                        Text(letters[k % 7]).font(.caption2.weight(.heavy)).foregroundStyle(Theme.dim)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("This week: played on \(week.filter(\.played).count) days, daily goal reached on \(week.filter(\.goalMet).count).")
            HStack(spacing: 0) {
                stat("\(p.nodes.values.filter(\.completed).count)", "steps done")
                stat("\(max(p.bestStreak, p.streak))", "best streak")
                stat("\(p.puzzlesSolved ?? 0)", "puzzles")
                stat("\(p.mistakesFixed ?? 0)", "mistakes fixed")
            }
        }
        .padding(16).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card.opacity(0.9), in: RoundedRectangle(cornerRadius: 18))
        .accessibilityIdentifier("badges.week")
    }

    private func stat(_ v: String, _ label: String) -> some View {
        VStack(spacing: 2) {
            Text(v).titleFont(24)
            Text(label).font(.caption).foregroundStyle(Theme.dim).lineLimit(1).minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }
}
