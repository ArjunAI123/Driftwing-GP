import Foundation

/// One child on a shared iPad or iPhone: a nickname, an icon and a colour. Each player's progress
/// is saved separately; nothing about them leaves the device.
public struct Player: Codable, Identifiable, Equatable, Hashable, Sendable {
    public var id: String
    public var name: String
    /// An SF Symbol name from `PlayerRoster.icons`.
    public var icon: String
    /// "#rrggbb" from `PlayerRoster.colors`.
    public var color: String
    public init(id: String, name: String, icon: String, color: String) {
        self.id = id; self.name = name; self.icon = icon; self.color = color
    }
}

/// Who plays on this device. There is always at least one player; the first one ("p1") owns the
/// save files from before players existed, so updating the app keeps everyone's progress.
public struct PlayerRoster: Codable, Equatable, Sendable {
    public static let maxPlayers = 4
    public static let maxNameLength = 14
    public static let firstID = "p1"
    public static let icons = ["star.fill", "pawprint.fill", "leaf.fill", "moon.fill", "hare.fill", "tortoise.fill", "paperplane.fill", "fish.fill"]
    public static let colors = ["#ffcf1a", "#4cc9f0", "#ff5d8f", "#7bd88f", "#b388ff", "#ff9f43", "#5ee6d0", "#f4f4f4"]

    public var players: [Player]
    public var currentID: String

    public init() {
        players = [Player(id: Self.firstID, name: "Player 1", icon: Self.icons[0], color: Self.colors[0])]
        currentID = Self.firstID
    }

    public var current: Player { players.first { $0.id == currentID } ?? players[0] }
    public var canAdd: Bool { players.count < Self.maxPlayers }
    public var others: [Player] { players.filter { $0.id != currentID } }

    /// A nickname with spaces trimmed, cut to the length limit, or nil when nothing is left.
    public static func cleanName(_ s: String) -> String? {
        let t = s.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return nil }
        return String(t.prefix(maxNameLength))
    }

    /// Adds a player with the first icon and colour nobody has yet. nil when the roster is full or
    /// the name is blank.
    @discardableResult
    public mutating func add(name: String) -> Player? {
        guard canAdd, let n = Self.cleanName(name) else { return nil }
        var k = 1
        while players.contains(where: { $0.id == "p\(k)" }) { k += 1 }
        let icon = Self.icons.first { i in !players.contains { $0.icon == i } } ?? Self.icons[0]
        let color = Self.colors.first { c in !players.contains { $0.color == c } } ?? Self.colors[0]
        let p = Player(id: "p\(k)", name: n, icon: icon, color: color)
        players.append(p)
        return p
    }

    /// Removes a player (never the last one). If they were playing, the first player takes over.
    @discardableResult
    public mutating func remove(_ id: String) -> Bool {
        guard players.count > 1, let i = players.firstIndex(where: { $0.id == id }) else { return false }
        players.remove(at: i)
        if currentID == id { currentID = players[0].id }
        return true
    }

    public mutating func rename(_ id: String, to name: String) {
        guard let n = Self.cleanName(name), let i = players.firstIndex(where: { $0.id == id }) else { return }
        players[i].name = n
    }

    public mutating func setIcon(_ id: String, icon: String, color: String) {
        guard let i = players.firstIndex(where: { $0.id == id }) else { return }
        players[i].icon = icon; players[i].color = color
    }

    /// Switches player. Returns false for an unknown id.
    @discardableResult
    public mutating func select(_ id: String) -> Bool {
        guard players.contains(where: { $0.id == id }) else { return false }
        currentID = id
        return true
    }
}
