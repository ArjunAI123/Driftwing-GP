import Foundation
import Testing
@testable import ApexLearn
@testable import ApexCore

let curriculum = try! CurriculumStore.bundled()

@Suite("Curriculum data integrity")
struct CurriculumTests {
    let c = curriculum

    @Test("ids are unique across worlds, units, nodes, questions and concepts")
    func uniqueIDs() {
        var seen = Set<String>()
        func add(_ id: String) { #expect(!seen.contains(id), "duplicate id \(id)"); seen.insert(id) }
        c.concepts.forEach { add("concept:" + $0.id) }
        for w in c.worlds { add("world:" + w.id); for u in w.units { add("unit:" + u.id); for n in u.nodes { add("node:" + n.id) } } }
        for n in c.lessons { for q in n.lesson!.check { add("q:" + q.id) }; if let p = n.lesson!.activity.predict { add("q:" + p.id) } }
    }

    @Test("worlds of 4–7 lessons, every unit ends in a race, each course's first world is free")
    func shape() {
        #expect(c.worlds.count >= 2)
        for s in c.subjects { #expect(c.worlds(in: s.id).first?.free == true, "\(s.id): first world should be free") }
        for w in c.worlds {
            let lessons = w.units.flatMap(\.nodes).filter { $0.kind == .lesson }
            #expect((4...7).contains(lessons.count), "\(w.id) has \(lessons.count) lessons")
            for u in w.units { #expect(u.nodes.last?.kind == .race, "\(u.id) should end with a race") }
            #expect(w.color.range(of: "^#[0-9a-fA-F]{6}$", options: .regularExpression) != nil)
        }
    }

    @Test("courses: four of them, each with worlds, a look, and a path that opens at its first node")
    func subjects() {
        #expect(c.subjects.map(\.id) == ["algebra-1", "physics-fundamentals", "physics-intermediate", "physics-advanced"])
        #expect(c.subject(Curriculum.defaultSubject) != nil)
        let ids = Set(c.subjects.map(\.id))
        for w in c.worlds { #expect(ids.contains(w.subject), "\(w.id): unknown course \(w.subject)") }
        let e = ProgressEngine(curriculum: c)
        for s in c.subjects {
            #expect(!c.worlds(in: s.id).isEmpty, "\(s.id) has no worlds")
            #expect(!s.icon.isEmpty && !s.blurb.isEmpty && (1...3).contains(s.level))
            for hex in [s.color, s.color2] { #expect(hex.range(of: "^#[0-9a-fA-F]{6}$", options: .regularExpression) != nil, "\(s.id) colour") }
            let first = c.nodes(in: s.id)[0]
            #expect(e.state(of: first.id, in: PlayerProgress(), entitled: false) == .open, "\(s.id) should open at \(first.id)")
            var p = PlayerProgress(); p.subjectID = s.id
            #expect(e.nextNode(p)?.id == first.id)
        }
        // free worlds only race on tracks that are free without the unlock
        for w in c.worlds where w.free {
            for n in w.units.flatMap(\.nodes) {
                let track = n.race?.track ?? n.lesson!.activity.track
                #expect(Courses.lessonCourses.contains(track) || Courses.def(track)?.practice == true, "\(n.id) uses paid track \(track)")
            }
        }
    }

    @Test("reading time grows with the card's words and the lesson's importance, within 20–60 s")
    func readingTime() {
        let short = Curriculum.Card(title: "Hi", body: ["A very short card about speed today."])
        let long = Curriculum.Card(title: "Long", body: [String(repeating: "word ", count: 60)], formula: "v = d ÷ t", example: "100 ÷ 5 = 20")
        #expect(short.readingSeconds() == 20, "short cards get the 20 s minimum")
        #expect(long.readingSeconds(importance: 3) > long.readingSeconds(importance: 2))
        #expect(long.readingSeconds(importance: 2) > long.readingSeconds(importance: 1))
        #expect(long.readingSeconds(importance: 2) > short.readingSeconds(importance: 2))
        for n in c.lessons {
            let l = n.lesson!
            #expect((1...3).contains(l.importance ?? 2), "\(n.id) importance")
            for card in l.cards { #expect((20...60).contains(card.readingSeconds(importance: l.importance ?? 2))) }
        }
    }

    @Test("old saves with no course still load and land on Physics Fundamentals")
    func oldSave() throws {
        let p = try JSONDecoder().decode(PlayerProgress.self, from: JSONEncoder().encode(PlayerProgress()))
        #expect(p.subjectID == nil)
        let json = String(decoding: try JSONEncoder().encode(PlayerProgress()), as: UTF8.self).replacingOccurrences(of: ",\"subjectID\":null", with: "")
        let old = try JSONDecoder().decode(PlayerProgress.self, from: Data(json.utf8))
        #expect(ProgressEngine(curriculum: c).currentSubject(old) == Curriculum.defaultSubject)
    }

    @Test("every node has the payload for its kind, on a real course")
    func payloads() {
        for n in c.allNodes {
            switch n.kind {
            case .lesson:
                #expect(n.lesson != nil && n.race == nil, "\(n.id)")
                if let a = n.lesson?.activity { #expect(Courses.def(a.track) != nil, "\(n.id): unknown track \(a.track)") }
            case .race:
                #expect(n.race != nil && n.lesson == nil, "\(n.id)")
                if let r = n.race { #expect(Courses.def(r.track) != nil && r.laps >= 1, "\(n.id)") }
            }
        }
    }

    @Test("lessons: 1–3 concept cards, a known concept, 3–5 check questions")
    func lessonShape() {
        let ids = Set(c.concepts.map(\.id))
        for n in c.lessons {
            let l = n.lesson!
            #expect(ids.contains(l.concept), "\(n.id): unknown concept \(l.concept)")
            #expect((1...3).contains(l.cards.count), "\(n.id)")
            #expect((3...5).contains(l.check.count), "\(n.id) has \(l.check.count) questions")
            for card in l.cards { #expect(!card.title.isEmpty && !card.body.isEmpty && card.body.allSatisfy { $0.count > 20 }, "\(n.id): thin card") }
        }
        for concept in c.concepts { #expect(!c.lessons(for: concept.id).isEmpty, "concept \(concept.id) is never taught") }
    }

    @Test("questions are well formed and every answer key is answerable")
    func questions() {
        var all = c.lessons.flatMap { $0.lesson!.check }
        all += c.lessons.compactMap { $0.lesson!.activity.predict }
        for q in all {
            #expect(!q.prompt.isEmpty && q.explain.count > 8, "\(q.id)")
            switch q.type {
            case .choice:
                let ch = q.choices ?? []
                #expect(ch.count >= 2 && Set(ch).count == ch.count, "\(q.id): choices")
                #expect(q.correct.map { ch.indices.contains($0) } ?? false, "\(q.id): correct index")
                #expect(q.isCorrect(choice: q.correct) && !q.isCorrect(choice: ((q.correct ?? 0) + 1) % max(1, ch.count)))
            case .numeric where q.value == nil:
                // an estimate before the drive: compared with a real measurement afterwards
                #expect(q.measure != nil, "\(q.id): an ungraded prediction needs something to compare with")
            case .numeric:
                #expect(q.value != nil && (q.tolerance ?? 0) >= 0, "\(q.id)")
                #expect(q.isCorrect(number: q.value) && !q.isCorrect(number: (q.value ?? 0) + (q.tolerance ?? 0) + 1))
            case .trueFalse:
                #expect(q.truth != nil, "\(q.id)")
                #expect(q.isCorrect(bool: q.truth) && !q.isCorrect(bool: !(q.truth ?? true)))
            }
        }
    }

    @Test("no placeholder text anywhere")
    func noPlaceholders() throws {
        let url = try #require(Bundle.module.url(forResource: "curriculum", withExtension: "json"))
        let text = try String(contentsOf: url, encoding: .utf8).lowercased()
        for bad in ["lorem", "todo", "tbd", "placeholder", "xxx", "fixme"] { #expect(!text.contains(bad), "found \(bad)") }
    }

    @Test("activity specs have what their kind needs")
    func activitySpecs() {
        for n in c.lessons {
            let a = n.lesson!.activity, T = Courses.track(a.track)
            if let z = a.startZone { #expect(T.zones[z] != nil, "\(n.id): no zone \(z) on \(a.track)") }
            switch a.kind {
            case .cruiseConvert: #expect(a.target != nil && a.choiceRange?.count == 2, "\(n.id)")
            case .clearTheGap: #expect(a.choiceRange?.count == 2 && a.startZone != nil, "\(n.id)")
            case .stopInBox: #expect(a.boxAt != nil && a.cruise != nil && a.brake != nil && a.predict != nil && a.choiceRange?.count == 2, "\(n.id)")
            case .launch, .gripSlide, .rings: #expect(a.target != nil, "\(n.id)")
            case .timedRun: #expect(a.distance != nil && a.target != nil && a.choiceRange?.count == 2, "\(n.id)")
            case .airtime: #expect(a.cruise != nil && a.jumps != nil, "\(n.id)")
            default: break
            }
        }
    }

    @Test("every lesson makes you think before you drive: a prediction or a number to work out")
    func thinkBeforeDriving() {
        for n in c.lessons {
            let a = n.lesson!.activity
            #expect(a.predict != nil || a.needsChoice, "\(n.id): nothing to predict or work out")
        }
    }

    @Test("the playground's demo path has a lesson from each world")
    func demo() {
        let d = c.demoOnly()
        #expect(d.worlds.count == 2)
        #expect(d.subjects.map(\.id) == [Curriculum.defaultSubject], "the playground stays on one course")
        #expect(d.lessons.count >= 2 && d.worlds.allSatisfy(\.free))
        #expect(d.lessons.allSatisfy { $0.lesson!.check.count == 2 }, "demo lessons are trimmed to fit 3 minutes")
        // the demo path unlocks in order from the first node, with nothing to buy
        let e = ProgressEngine(curriculum: d)
        var p = PlayerProgress()
        for n in d.allNodes {
            #expect(e.state(of: n.id, in: p, entitled: false) == .open, "\(n.id)")
            p.nodes[n.id] = .init(completed: true)
        }
    }

    // The content quotes numbers about the courses and the car. Check them against the real thing.
    @Test("facts in the lessons match the game")
    func factsMatchTheGame() throws {
        let drag = Courses.track(Courses.dragStrip), meridian = Courses.track(Courses.meridian), circle = Courses.track(Courses.skidCircle)
        #expect(abs(Double(drag.sprintEnd!) * drag.ds - 1700) < 2, "Drag Strip is 1,700 m")
        #expect(abs(meridian.L - 3740) < 5, "Meridian lap is about 3,740 m")
        #expect(meridian.cps.count == 10, "Meridian has 10 gates")
        #expect(abs(abs(meridian.headingChange(from: 0, to: meridian.N - 1)) - 720) < 5, "Meridian's turns add to 720°")
        #expect(abs(circle.L - 2 * .pi * 160) < 5, "Skid Circle radius 160 m")
        #expect(PhysicsParams.standard.G == 24 && PhysicsParams.standard.brake == 58)
        #expect(CourseKit.tierAt == [0.7, 1.6, 2.8])
        // "In races your car cruises at 83 m/s. That's 83 × 3.6 ≈ 300 km/h"
        #expect(abs(Autopilot.cruise - 83) < 0.5 && abs(Units.kmh(Autopilot.cruise) - 300) < 1e-9)
        let raceTop = Autopilot.raceParams.vmax * CarBuild.all.map(\.stats.spd).min()!
        #expect(raceTop > Autopilot.cruise + 2, "every car can reach 300 km/h in a race")
        // Red Rock's first mesa gap is 40 m long
        let R = Courses.track(Courses.redRock)
        var i = 0; while R.flag[i] & TrackFlag.gap == 0 { i += 1 }
        var e = i; while R.flag[e + 1] & TrackFlag.gap != 0 { e += 1 }
        #expect(abs(Double(e - i + 1) * R.ds - 40) < 1)
        // the lessons' activity briefings match the specs they describe
        let stop = try #require(c.node("w1-stopping")?.lesson?.activity)
        let want = stop.cruise! * stop.cruise! / (2 * stop.brake!)
        #expect(abs(want - (stop.predict?.value ?? 0)) < 1e-9)
    }
}

@Suite("Challenge edition")
struct ChallengeEditionTests {
    @Test("everything is open; only the Challenge's lesson is trimmed; its question is still there")
    func edition() throws {
        let full = try CurriculumStore.bundled()
        let c = full.challengeEdition()
        #expect(c.worlds.allSatisfy { $0.free == true })
        #expect(c.lessons.count == full.lessons.count && c.subjects.count == full.subjects.count)
        #expect(c.node("w1-speed")?.lesson?.check.count == 1)
        #expect(c.node("w2-projectile")?.lesson?.check.count == full.node("w2-projectile")?.lesson?.check.count)
        let e = ProgressEngine(curriculum: c)
        #expect(e.question("w2-projectile-3")?.type == .numeric, "the Challenge's step 3 question")
    }
}
