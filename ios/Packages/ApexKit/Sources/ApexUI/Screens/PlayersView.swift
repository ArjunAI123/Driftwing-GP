import SwiftUI
#if canImport(ApexLearn)
import ApexLearn
#endif

/// A player's round badge: their icon on their colour.
struct PlayerAvatar: View {
    let player: Player
    var size: CGFloat = 36

    var body: some View {
        Image(systemName: player.icon)
            .font(.system(size: size * 0.46, weight: .black))
            .foregroundStyle(Color.isLight(player.color) ? .black : .white)
            .frame(width: size, height: size)
            .background(Color(hex: player.color), in: Circle())
            .accessibilityHidden(true)
    }
}

/// "Who's playing?": shown at launch when more than one child plays on this device, and from the
/// player button on the map. Choosing needs no grown-up; adding and removing players does (it's in
/// the parent dashboard).
struct PlayerPickerView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.isLarge) private var large

    var body: some View {
        VStack(spacing: 20) {
            Text("Who's playing?").titleFont(large ? 60 : 38).foregroundStyle(Theme.accent)
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 22) { buttons }
                VStack(spacing: 14) { buttons }
            }
            Text("Grown-ups can add or remove players in the parent dashboard.")
                .font(.footnote).foregroundStyle(Theme.dim).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
        }
        .padding(24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AppBackdrop())
        .foregroundStyle(.white)
    }

    @ViewBuilder private var buttons: some View {
        ForEach(model.roster.players) { p in
            Button {
                Feedback.play(.tap)
                model.switchPlayer(p.id)
            } label: {
                VStack(spacing: 10) {
                    PlayerAvatar(player: p, size: large ? 120 : 72)
                        .overlay(Circle().stroke(.white, lineWidth: p.id == model.roster.currentID ? 4 : 0))
                    Text(p.name).font((large ? Font.title : .title3).weight(.heavy)).lineLimit(1).minimumScaleFactor(0.7)
                }
                .frame(minWidth: large ? 180 : 120)
                .padding(14)
                .background(Theme.card, in: RoundedRectangle(cornerRadius: 22))
            }
            .buttonStyle(PressableStyle())
            .accessibilityLabel(p.name)
            .accessibilityIdentifier("players.choose.\(p.id)")
        }
    }
}

/// Parent dashboard: the players on this device. Each one has their own progress, streak, badges,
/// settings and best laps. Purchases and the one free world are shared by the whole device.
struct PlayersSection: View {
    @Environment(AppModel.self) private var model
    @StateObject private var newName = Local("")
    @StateObject private var editing = Local<Player?>(nil)
    @StateObject private var editName = Local("")
    @StateObject private var removing = Local<Player?>(nil)

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Players").font(.headline)
            Text("Up to \(PlayerRoster.maxPlayers) children can each have their own progress, streak, badges and best laps on this device. Use a nickname; it stays on this device. Purchases and the free world are shared.")
                .font(.caption).foregroundStyle(Theme.dim).fixedSize(horizontal: false, vertical: true)
            ForEach(model.roster.players) { p in
                let summary = model.playerSummaries.first { $0.id == p.id }
                HStack(spacing: 12) {
                    Menu {
                        ForEach(Array(zip(PlayerRoster.icons, PlayerRoster.colors)), id: \.0) { icon, color in
                            Button { model.setPlayerIcon(p.id, icon: icon, color: color) } label: { Label(iconName(icon), systemImage: icon) }
                        }
                    } label: { PlayerAvatar(player: p, size: 44) }
                    .accessibilityLabel("Change \(p.name)'s icon")
                    VStack(alignment: .leading, spacing: 2) {
                        Text(p.name).font(.headline)
                        if let line = summary?.line { Text(line).font(.caption).foregroundStyle(Theme.dim).accessibilityIdentifier("players.summary.\(p.id)") }
                        if p.id == model.roster.currentID { Text("playing now").font(.caption.weight(.bold)).foregroundStyle(Theme.good) }
                    }
                    Spacer()
                    Button("Rename") { editName.value = p.name; editing.value = p }
                        .font(.subheadline.weight(.bold)).foregroundStyle(Theme.sky)
                        .accessibilityIdentifier("players.rename.\(p.id)")
                    if model.hasSeveralPlayers {
                        Button(role: .destructive) { removing.value = p } label: { Image(systemName: "trash") }
                            .foregroundStyle(Theme.bad).frame(minWidth: 44, minHeight: 44)
                            .accessibilityLabel("Remove \(p.name)").accessibilityIdentifier("players.remove.\(p.id)")
                    }
                }
                .padding(10).background(Theme.cardHi, in: RoundedRectangle(cornerRadius: 12))
            }
            if model.roster.canAdd {
                HStack(spacing: 10) {
                    TextField("Nickname", text: $newName.value)
                        .textFieldStyle(.roundedBorder).foregroundStyle(.black)
                        .autocorrectionDisabled()
                        .onSubmit(add)
                        .accessibilityIdentifier("players.newName")
                    Button(action: add) { Label("Add player", systemImage: "person.badge.plus").font(.subheadline.weight(.bold)) }
                        .disabled(PlayerRoster.cleanName(newName.value) == nil)
                        .foregroundStyle(Theme.accent)
                        .accessibilityIdentifier("players.add")
                }
            }
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
        .alert("Rename \(editing.value?.name ?? "")", isPresented: Binding(get: { editing.value != nil }, set: { if !$0 { editing.value = nil } })) {
            TextField("Nickname", text: $editName.value)
            Button("Save") { if let p = editing.value { model.renamePlayer(p.id, to: editName.value) }; editing.value = nil }
            Button("Cancel", role: .cancel) { editing.value = nil }
        }
        .confirmationDialog("Remove \(removing.value?.name ?? "")?", isPresented: Binding(get: { removing.value != nil }, set: { if !$0 { removing.value = nil } }), titleVisibility: .visible) {
            Button("Remove and delete their progress", role: .destructive) {
                if let p = removing.value { model.removePlayer(p.id) }
                removing.value = nil
            }
            Button("Cancel", role: .cancel) { removing.value = nil }
        } message: { Text("Their lessons, XP, badges and best laps on this device will be deleted. This can't be undone.") }
    }

    private func add() {
        if model.addPlayer(name: newName.value) != nil { newName.value = "" }
    }

    private func iconName(_ s: String) -> String {
        s.replacingOccurrences(of: ".fill", with: "").replacingOccurrences(of: "paperplane", with: "paper plane").capitalized
    }
}
