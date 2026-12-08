import Foundation
import StoreKit
import Observation
import ApexUI

/// StoreKit 2: one non-consumable, "Unlock all courses". Buttons open Apple's payment sheet directly;
/// Apple asks for Face ID or the password, or sends an Ask to Buy request to a parent. Purchases are
/// verified on device; no server, no receipts sent anywhere.
@MainActor @Observable
final class StoreEntitlements: Entitlements {
    private(set) var allWorldsUnlocked = false
    private(set) var product: Product?
    private var updates: Task<Void, Never>?

    var priceText: String? { product?.displayPrice }
    var purchasesAvailable: Bool { AppStore.canMakePayments }

    /// Loads the product, checks existing purchases and listens for new ones (Ask to Buy approvals, refunds).
    func start() async {
        if updates == nil {
            updates = Task { [weak self] in
                for await result in Transaction.updates {
                    if case .verified(let t) = result { await t.finish() }
                    await self?.refresh()
                }
            }
        }
        product = try? await Product.products(for: [AppConfig.unlockProductID]).first
        await refresh()
    }

    func refresh() async {
        var owned = false
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result, t.productID == AppConfig.unlockProductID, t.revocationDate == nil { owned = true }
        }
        allWorldsUnlocked = owned
    }

    func purchase() async -> PurchaseResult {
        if product == nil { product = try? await Product.products(for: [AppConfig.unlockProductID]).first }
        guard let product else { return .failed }
        do {
            switch try await product.purchase() {
            case .success(let v):
                if case .verified(let t) = v { await t.finish() }
                await refresh()
                return allWorldsUnlocked ? .unlocked : .failed
            case .pending: return .pending          // Ask to Buy: arrives later via Transaction.updates
            case .userCancelled: return .cancelled
            @unknown default: return .failed
            }
        } catch { return .failed }
    }

    func restore() async {
        try? await AppStore.sync()
        await refresh()
    }
}
