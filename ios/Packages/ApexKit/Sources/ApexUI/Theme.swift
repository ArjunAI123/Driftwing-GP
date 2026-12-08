import SwiftUI
#if os(iOS)
import UIKit
#endif

/// View-local state held with `@StateObject`. (Used instead of `@State`, which is a macro in the
/// newest SDKs and can't be compiled with the Command Line Tools alone; see DECISIONS.md §8.)
final class Local<Value>: ObservableObject {
    @Published var value: Value
    init(_ v: Value) { value = v }
}

extension Color {
    /// True for bright colours, where black text reads better than white.
    static func isLight(_ hex: String) -> Bool {
        var v: UInt64 = 0
        Scanner(string: hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&v)
        let r = Double((v >> 16) & 0xff) / 255, g = Double((v >> 8) & 0xff) / 255, b = Double(v & 0xff) / 255
        return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55
    }

    init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&v)
        self.init(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
    }
}

/// The app's look: night-sky navy, Apex yellow, rounded heavy type.
enum Theme {
    static let bg = Color(hex: "#0a0e19")
    static let card = Color(hex: "#151b2c")
    static let cardHi = Color(hex: "#1e2740")
    static let accent = Color(hex: "#ffcf1a")
    static let good = Color(hex: "#3ddc84")
    static let bad = Color(hex: "#ff4558")
    static let sky = Color(hex: "#39c6ff")
    static let text = Color.white
    static let dim = Color.white.opacity(0.7)
    static let carColors = ["#ffcf1a", "#ff4558", "#3aa6ff", "#3ddc84", "#ff7a1a", "#b46bff", "#f2f4f8", "#14d3c2"]

    /// Car paints: the eight everyone has, then special ones that each come with a badge.
    struct Paint: Identifiable { let name: String; let hex: String; let badge: String?; var id: String { hex } }
    static let paints: [Paint] = zip(["Apex yellow", "Racing red", "Sky blue", "Green", "Orange", "Purple", "White", "Teal"], carColors).map { Paint(name: $0, hex: $1, badge: nil) } + [
        Paint(name: "Gold rush", hex: "#e8b923", badge: "first-gold"),
        Paint(name: "Bubblegum", hex: "#ff6fb5", badge: "lessons-10"),
        Paint(name: "Ice", hex: "#bfe8ff", badge: "goal-1"),
        Paint(name: "Midnight", hex: "#3b3f9e", badge: "world-1"),
        Paint(name: "Lava", hex: "#ff3b1f", badge: "streak-7"),
        Paint(name: "Mint", hex: "#7ef0c5", badge: "perfect-5"),
        Paint(name: "Royal", hex: "#c9a227", badge: "boss"),
    ]

    /// Rounded heavy type at a fixed size. Screens use `.titleFont(_:)`, which also follows the text size.
    static func title(_ s: CGFloat = 28) -> Font { .system(size: s, weight: .heavy, design: .rounded) }
}

/// A big, friendly primary button.
struct BigButton: View {
    let title: String
    var systemImage: String?
    var color: Color = Theme.accent
    var id: String?
    let action: () -> Void
    @Environment(\.isEnabled) private var enabled

    var body: some View {
        // disabled: a grey key with light text (still readable), not a dimmed yellow one
        let color = enabled ? color : Theme.cardHi
        Button { Feedback.play(.tap); action() } label: {
            HStack(spacing: 10) {
                if let s = systemImage { Image(systemName: s) }
                Text(title)
            }
            .font(.system(.title3, design: .rounded).weight(.heavy))
            .foregroundStyle(enabled ? Color.black : Color.white.opacity(0.75))
            .frame(maxWidth: 420, minHeight: 56)
            .background {
                // a chunky key: darker edge below, a soft shine on top
                ZStack {
                    RoundedRectangle(cornerRadius: 18).fill(color.mix(with: .black, by: 0.35)).offset(y: 4)
                    RoundedRectangle(cornerRadius: 18).fill(LinearGradient(colors: [color.mix(with: .white, by: 0.22), color], startPoint: .top, endPoint: .bottom))
                }
            }
        }
        .buttonStyle(KeyPressStyle())
        .accessibilityIdentifier(id ?? title)
    }
}

/// Presses down onto its edge like a keyboard key.
struct KeyPressStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .offset(y: configuration.isPressed ? 3 : 0)
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(.spring(response: 0.2, dampingFraction: 0.6), value: configuration.isPressed)
    }
}

/// Hearts, streak and XP, as shown on the path header.
struct StatsBar: View {
    let hearts: Int, streak: Int, xp: Int
    /// Today's XP and the daily goal; the bolt gets a ring that fills as today's XP grows.
    var today = 0, goal = 0
    /// Streak freezes saved: a small snowflake by the flame.
    var freezes = 0
    var body: some View {
        HStack(spacing: 18) {
            HStack(spacing: 4) {
                Label("\(streak)", systemImage: "flame.fill").foregroundStyle(.orange)
                if freezes > 0 {
                    Label("\(freezes)", systemImage: "snowflake").labelStyle(.iconOnly).font(.subheadline.weight(.black)).foregroundStyle(Theme.sky)
                        .overlay(alignment: .bottomTrailing) { if freezes > 1 { Text("\(freezes)").font(.system(size: 9, weight: .black)).foregroundStyle(.white).offset(x: 5, y: 3) } }
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(streak) day streak" + (freezes > 0 ? ", \(freezes) streak \(freezes == 1 ? "freeze" : "freezes") saved" : ""))
            .accessibilityIdentifier("stats.streak")
            Label("\(hearts)", systemImage: "heart.fill").foregroundStyle(Theme.bad)
                .accessibilityLabel("\(hearts) hearts")
            HStack(spacing: 6) {
                GoalRing(today: today, goal: goal)
                Text("\(xp) XP")
            }
            .foregroundStyle(Theme.accent)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(goal > 0 ? "\(xp) XP. Today \(today) of \(goal) XP goal\(today >= goal ? ", reached" : "")" : "\(xp) XP")
            .accessibilityIdentifier("stats.goal")
        }
        .lineLimit(1).fixedSize()
        .font(.headline.weight(.heavy))
    }
}

/// A bolt in a ring that fills with today's XP; it turns green with a tick once the daily goal is met.
struct GoalRing: View {
    let today: Int, goal: Int
    var size: CGFloat = 26
    var body: some View {
        let f = goal > 0 ? min(1, Double(today) / Double(goal)) : 1
        let met = goal > 0 && today >= goal
        ZStack {
            Circle().stroke(.white.opacity(0.15), lineWidth: 3)
            Circle().trim(from: 0, to: f).stroke(met ? Theme.good : Theme.accent, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                .rotationEffect(.degrees(-90))
            Image(systemName: met ? "checkmark" : "bolt.fill").font(.system(size: size * 0.45, weight: .black))
                .foregroundStyle(met ? Theme.good : Theme.accent)
        }
        .frame(width: size, height: size)
        .animation(.spring(response: 0.5, dampingFraction: 0.7), value: f)
    }
}

/// True on iPad-sized screens (regular width and height), where layouts get more room and bigger type.
struct IsLargeKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    var isLarge: Bool {
        get { self[IsLargeKey.self] }
        set { self[IsLargeKey.self] = newValue }
    }
}

/// Sets `isLarge` from the size classes for everything below it.
struct LargeScreenReader: ViewModifier {
    @Environment(\.horizontalSizeClass) private var h
    @Environment(\.verticalSizeClass) private var v
    func body(content: Content) -> some View { content.environment(\.isLarge, h == .regular && v == .regular) }
}

/// A scroll view whose content is centred vertically when it's shorter than the screen.
struct CenteredScroll<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        GeometryReader { g in
            ScrollView {
                content.frame(maxWidth: .infinity, minHeight: g.size.height)
            }
            .scrollBounceBehavior(.basedOnSize)
        }
    }
}

/// Shown on a result screen when that lesson or race took today's XP past the daily goal.
struct DailyGoalBadge: View {
    let goal: Int
    var freezeEarned = false
    @State private var shown = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        HStack(spacing: 8) {
            GoalRing(today: goal, goal: goal, size: 24)
            VStack(alignment: .leading, spacing: 1) {
                Text("Daily goal reached: \(goal) XP today!").font(.headline.weight(.heavy))
                if freezeEarned {
                    Label("+1 streak freeze: a missed day won't break your streak", systemImage: "snowflake").font(.caption.weight(.bold)).foregroundStyle(Theme.sky)
                }
            }
        }
        .foregroundStyle(Theme.good)
        .padding(.horizontal, 12).padding(.vertical, 7)
        .background(Theme.good.opacity(0.15), in: Capsule())
        .overlay(Capsule().stroke(Theme.good.opacity(0.5), lineWidth: 1))
        .scaleEffect(shown ? 1 : 0.6).opacity(shown ? 1 : 0)
        .onAppear {
            if reduceMotion { shown = true } else { withAnimation(.spring(response: 0.45, dampingFraction: 0.6).delay(0.5)) { shown = true } }
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("result.goal")
    }
}

/// Tells VoiceOver users something that happened on screen without moving their focus (lap
/// changes, the gap to the ghost, a race result). Does nothing when VoiceOver is off.
@MainActor
enum Announce {
    static func say(_ text: String) {
        #if os(iOS)
        guard UIAccessibility.isVoiceOverRunning else { return }
        #endif
        AccessibilityNotification.Announcement(text).post()
    }
}

/// "Larger lesson text" in Settings: lessons and practice use at least this text size, on top of
/// whatever the system's text size is.
struct LessonTextSize: ViewModifier {
    let larger: Bool
    @Environment(\.dynamicTypeSize) private var size
    func body(content: Content) -> some View {
        content.environment(\.dynamicTypeSize, larger ? max(size, .xxLarge) : size)
    }
}

/// Rounded heavy titles that grow and shrink with the text size (the device's, or "Larger lesson
/// text"), capped at 1.5× so landscape phone screens still fit.
struct TitleFont: ViewModifier {
    let size: CGFloat
    @Environment(\.dynamicTypeSize) private var type
    static func scale(_ t: DynamicTypeSize) -> CGFloat {
        switch t {
        case .xSmall: 0.82
        case .small: 0.88
        case .medium: 0.94
        case .large: 1
        case .xLarge: 1.1
        case .xxLarge: 1.2
        case .xxxLarge: 1.3
        default: 1.5
        }
    }
    func body(content: Content) -> some View { content.font(Theme.title(size * Self.scale(type))) }
}

extension View {
    func titleFont(_ size: CGFloat = 28) -> some View { modifier(TitleFont(size: size)) }
}
