import Foundation
#if canImport(UserNotifications)
import UserNotifications
#endif
#if canImport(ApexLearn)
import ApexLearn
#endif

/// The optional daily reminder a parent can set in the dashboard. It's a local notification (no
/// server, nothing sent anywhere). Only the next one is ever scheduled: it skips a day already
/// played, and a child who stops playing gets one reminder, not one every day.
enum Reminders {
    static let id = "daily-reminder"

    static func reschedule(_ p: PlayerProgress, engine: ProgressEngine, now: Date = Date()) {
        #if canImport(UserNotifications) && os(iOS)
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [id])
        guard let minutes = p.reminderMinutes else { return }
        let fire = engine.nextReminder(p, minutes: minutes, now: now)
        let content = UNMutableNotificationContent()
        content.title = "Ready for a lap?"
        content.body = engine.currentStreak(p, now: now) > 1
            ? "A quick lesson keeps your \(engine.currentStreak(p, now: now))-day streak going."
            : "A five-minute lesson is waiting on the map."
        content.sound = .default
        let comps = engine.calendar.dateComponents([.year, .month, .day, .hour, .minute], from: fire)
        center.add(UNNotificationRequest(identifier: id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)))
        #endif
    }

    /// Asks permission (the first time) and reports whether notifications are allowed.
    static func requestPermission() async -> Bool {
        #if canImport(UserNotifications) && os(iOS)
        return (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false
        #else
        return false
        #endif
    }
}
