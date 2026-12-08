import Foundation

/// A worked answer broken into steps for the "Watch it worked out" replay: one step per sentence,
/// and inside a step each "= …" (or "≈ …") of a calculation appears on its own beat.
public struct WorkedStep: Sendable, Equatable {
    /// The pieces revealed one after another, e.g. ["distance = speed × time", "= 20 × 6", "= 120 m."].
    public let parts: [String]
    /// A calculation (has "=" or "≈"), as opposed to a sentence of explanation.
    public var isWorking: Bool { parts.count > 1 }
    public var text: String { parts.joined(separator: " ") }
}

public enum WorkedSteps {
    /// Splits a hint and an explanation into steps. The hint (usually the formula) comes first,
    /// unless the explanation already contains it.
    public static func steps(hint: String?, explain: String) -> [WorkedStep] {
        var sentences: [String] = []
        if let h = hint?.trimmingCharacters(in: .whitespacesAndNewlines), !h.isEmpty, !explain.contains(h) { sentences += split(h) }
        sentences += split(explain)
        return sentences.map { WorkedStep(parts: beats($0)) }
    }

    /// Sentences: split after ". ", "! " or "? " when the next word starts with a capital letter or a
    /// digit (so "0.5 h" and "e.g. this" stay whole), and at line breaks.
    static func split(_ text: String) -> [String] {
        var out: [String] = []
        for line in text.components(separatedBy: .newlines) {
            var cur = ""
            let chars = Array(line)
            var i = 0
            while i < chars.count {
                cur.append(chars[i])
                if ".!?".contains(chars[i]), i + 2 < chars.count, chars[i + 1] == " ",
                   chars[i + 2].isUppercase || chars[i + 2].isNumber,
                   !(chars[i] == "." && i > 0 && chars[i - 1].isNumber && chars[i + 2].isNumber) {
                    out.append(cur.trimmingCharacters(in: .whitespaces)); cur = ""; i += 1
                }
                i += 1
            }
            let t = cur.trimmingCharacters(in: .whitespaces)
            if !t.isEmpty { out.append(t) }
        }
        return out.filter { !$0.isEmpty }
    }

    /// The beats of one sentence: everything before the first " = " or " ≈ ", then each "= …" piece.
    static func beats(_ sentence: String) -> [String] {
        var parts: [String] = []
        var cur = ""
        let chars = Array(sentence)
        var i = 0
        while i < chars.count {
            if i > 0, i + 1 < chars.count, chars[i - 1] == " ", chars[i] == "=" || chars[i] == "≈", chars[i + 1] == " " {
                let t = cur.trimmingCharacters(in: .whitespaces)
                if !t.isEmpty { parts.append(t) }
                cur = String(chars[i])
            } else {
                cur.append(chars[i])
            }
            i += 1
        }
        let t = cur.trimmingCharacters(in: .whitespaces)
        if !t.isEmpty { parts.append(t) }
        return parts
    }

    /// The numbers written in a question's prompt, so the replay can mark where each one is used.
    public static func numbers(in prompt: String) -> Set<String> {
        var out: Set<String> = []
        var cur = ""
        for ch in prompt + " " {
            if ch.isNumber || (ch == "." && !cur.isEmpty) || (ch == "," && !cur.isEmpty) { cur.append(ch) }
            else {
                let t = cur.trimmingCharacters(in: CharacterSet(charactersIn: ".,"))
                if !t.isEmpty { out.insert(t) }
                cur = ""
            }
        }
        return out
    }
}
