import XCTest

/// Onboarding → first lesson (cards, the Drag Strip activity, the check) → first race.
/// The app's "-uitest" mode starts from empty progress and turns on full steering help; the
/// autopilot always works the pedals, so the races drive themselves. The test also checks that the
/// race screen has no gas, brake or drift buttons.
final class FirstRunFlowUITests: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    private func tap(_ app: XCUIApplication, _ id: String, timeout: TimeInterval = 10, file: StaticString = #filePath, line: UInt = #line) {
        let e = app.descendants(matching: .any)[id]
        XCTAssertTrue(e.waitForExistence(timeout: timeout), "\(id) never appeared", file: file, line: line)
        e.tap()
    }

    /// The element is inside the visible window now, not just somewhere in a scroll view.
    private func assertOnScreen(_ app: XCUIApplication, _ id: String, file: StaticString = #filePath, line: UInt = #line) {
        let e = app.descendants(matching: .any)[id]
        XCTAssertTrue(e.waitForExistence(timeout: 5), "\(id) never appeared", file: file, line: line)
        let win = app.windows.firstMatch.frame
        XCTAssertTrue(win.contains(e.frame), "\(id) is off screen: \(e.frame) not in \(win)", file: file, line: line)
    }

    private func attach(_ app: XCUIApplication, _ name: String) {
        let a = XCTAttachment(screenshot: app.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a)
    }

    private func answerNumber(_ app: XCUIApplication, _ value: String) {
        tap(app, "question.number")
        app.typeText(value)
        submitNumber(app)
    }

    /// Players send a typed number with the button above the number pad (the screen's own button
    /// can be behind the pad); with a hardware keyboard there's no pad, so use the screen's button.
    private func submitNumber(_ app: XCUIApplication) {
        let send = app.descendants(matching: .any)["keyboard.submit"]
        if send.exists && send.isHittable { send.tap() } else { tap(app, "question.submit") }
    }

    func testOnboardingThenFirstLesson() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest"]
        app.launch()

        // onboarding
        tap(app, "onboarding.start")
        tap(app, "car.formula")
        tap(app, "onboarding.next")
        // pick a course: all four are offered
        for id in ["algebra-1", "physics-fundamentals", "physics-intermediate", "physics-advanced"] {
            XCTAssertTrue(app.descendants(matching: .any)["course.\(id)"].waitForExistence(timeout: 5), "course \(id) missing")
        }
        tap(app, "course.physics-fundamentals")
        XCTAssertTrue(app.descendants(matching: .any)["onboarding.steering"].waitForExistence(timeout: 5))
        tap(app, "onboarding.finish")

        // concept cards
        tap(app, "lesson.continue")
        tap(app, "lesson.continue")
        // predict before the drive: the guess is locked in, then compared afterwards
        answerNumber(app, "20")
        XCTAssertTrue(app.descendants(matching: .any)["question.feedback"].label.contains("Locked in"))
        tap(app, "lesson.continue")

        // the Drag Strip sprint drives itself in UI-test mode (about 23 s with the countdown)
        let results = app.descendants(matching: .any)["results.title"]
        XCTAssertTrue(results.waitForExistence(timeout: 90), "the sprint never finished")
        XCTAssertEqual(results.label, "Activity complete!")
        let prediction = app.descendants(matching: .any)["results.prediction"]
        XCTAssertTrue(prediction.exists && prediction.label.contains("You guessed 20 s"), prediction.label)
        tap(app, "results.continue")

        // the check: 1,700 m in 20 s; which is a speed; 25 m/s for 4 s; average vs top speed
        answerNumber(app, "85")
        XCTAssertTrue(app.descendants(matching: .any)["question.feedback"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.descendants(matching: .any)["question.feedback"].label.contains("Correct"))
        tap(app, "question.continue")
        tap(app, "question.choice.2")
        // the button to move on must be visible without scrolling (it used to sit below the answers)
        assertOnScreen(app, "question.continue")
        attach(app, "quiz answered")
        tap(app, "question.continue")
        answerNumber(app, "100"); tap(app, "question.continue")
        tap(app, "question.false")
        assertOnScreen(app, "question.continue")
        tap(app, "question.continue")

        let summary = app.descendants(matching: .any)["summary.title"]
        XCTAssertTrue(summary.waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["4 of 4 right"].exists)
        tap(app, "summary.continue")

        // back on the path: lesson 1 done, lesson 2 open
        let first = app.descendants(matching: .any)["path.node.w1-speed"]
        XCTAssertTrue(first.waitForExistence(timeout: 5))
        XCTAssertTrue(first.label.contains("done"))
        XCTAssertTrue(app.descendants(matching: .any)["path.node.w1-units"].label.contains("ready"))
    }

    /// The Swift Student Challenge path end to end, timing each step. The test answers instantly,
    /// so the printed times are the floor: the app's own waiting (the sprint, the jump, animations).
    func testChallengeModeRunsStartToFinish() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-challenge"]
        app.launch()
        let t0 = Date()
        var marks: [String] = []
        func mark(_ s: String) { marks.append(String(format: "%@ %.0f s", s, Date().timeIntervalSince(t0))) }

        XCTAssertTrue(app.descendants(matching: .any)["challenge.hook"].waitForExistence(timeout: 8))
        attach(app, "challenge intro")
        tap(app, "challenge.start")
        // step 1: the speed lesson, one question
        tap(app, "lesson.continue"); tap(app, "lesson.continue")
        answerNumber(app, "20"); tap(app, "lesson.continue")
        let results = app.descendants(matching: .any)["results.title"]
        XCTAssertTrue(results.waitForExistence(timeout: 90), "the sprint never finished")
        mark("sprint done")
        tap(app, "results.continue")
        answerNumber(app, "85"); tap(app, "question.continue")
        XCTAssertTrue(app.descendants(matching: .any)["summary.title"].waitForExistence(timeout: 5), "one question, then the summary")
        tap(app, "summary.continue")
        mark("lesson done")
        // step 2: the Moon jump (v 20 m/s, h 10 m, g 1.6 m/s² lands about 70.7 m out)
        tap(app, "challenge.experiment")
        XCTAssertTrue(app.descendants(matching: .any)["experiments.coach"].label.contains("Moon"))
        tap(app, "question.number"); app.typeText("70"); tap(app, "keyboard.submit")
        let result = app.descendants(matching: .any)["experiments.result"]
        XCTAssertTrue(result.waitForExistence(timeout: 15))
        XCTAssertTrue(result.label.contains("70.71") && result.label.contains("Great prediction"), result.label)
        XCTAssertTrue(app.descendants(matching: .any)["experiments.run"].label.contains("Run again"), "the run is still on the stage")
        attach(app, "moon jump")
        // the same jump on Earth, drawn over the Moon jump's faint trail
        tap(app, "experiments.earth")
        XCTAssertTrue(app.descendants(matching: .any)["experiments.coach"].label.contains("9.8"))
        tap(app, "experiments.run")
        let coach = app.descendants(matching: .any)["experiments.coach"]
        let compared = expectation(for: NSPredicate(format: "label CONTAINS '28.57'"), evaluatedWith: coach)
        wait(for: [compared], timeout: 15)
        attach(app, "earth jump")
        tap(app, "challenge.next")
        mark("experiment done")
        // step 3: one question (airtime × speed), then the worked example
        let prompt = app.descendants(matching: .any)["question.prompt"]
        XCTAssertTrue(prompt.waitForExistence(timeout: 5))
        XCTAssertTrue(prompt.label.contains("0.6 s at 70 m/s"), prompt.label)
        answerNumber(app, "42")
        tap(app, "challenge.watch")
        let next = app.descendants(matching: .any)["worked.next"]
        XCTAssertTrue(app.descendants(matching: .any)["worked.step.0"].waitForExistence(timeout: 5))
        for _ in 0..<12 where next.exists { next.tap() }
        tap(app, "worked.done")
        tap(app, "question.continue")
        XCTAssertTrue(app.descendants(matching: .any)["challenge.done"].waitForExistence(timeout: 5))
        mark("challenge done")
        let mine = app.descendants(matching: .any)["challenge.results"]
        XCTAssertTrue(mine.label.contains("70.71") && mine.label.contains("28.57") && mine.label.contains("first time"), mine.label)
        attach(app, "challenge outro")
        print("CHALLENGE TIMING: " + marks.joined(separator: ", "))
        // explore everything: the full app's map, with every course
        tap(app, "challenge.explore")
        XCTAssertTrue(app.descendants(matching: .any)["path.node.w1-speed"].waitForExistence(timeout: 8), "the full map opens")
        XCTAssertTrue(app.descendants(matching: .any)["path.node.w1-speed"].label.contains("done"), "progress carries over")
    }

    func testFirstRaceOnThePath() {
        let app = XCUIApplication()
        // progress seeded with the first three lessons done, so the Meridian race is next
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()

        tap(app, "path.node.w1-race-meridian")
        tap(app, "race.start")
        // steering only: no pedal or drift buttons on the race screen
        XCTAssertTrue(app.descendants(matching: .any)["race.time"].waitForExistence(timeout: 10))
        for id in ["control.gas", "control.brake", "control.drift", "control.recenter"] {
            XCTAssertFalse(app.descendants(matching: .any)[id].exists, "\(id) should not exist")
        }
        let result = app.descendants(matching: .any)["raceresult.title"]
        XCTAssertTrue(result.waitForExistence(timeout: 150), "the race never finished")
        // the speed graph works out the run's average speed
        tap(app, "raceresult.graph")
        let avg = app.descendants(matching: .any)["graph.average"]
        XCTAssertTrue(avg.waitForExistence(timeout: 5))
        XCTAssertTrue(avg.label.contains("m/s"), avg.label)
        attach(app, "speed graph")
        tap(app, "graph.close")
        tap(app, "raceresult.continue")

        let node = app.descendants(matching: .any)["path.node.w1-race-meridian"]
        XCTAssertTrue(node.waitForExistence(timeout: 5))
        XCTAssertTrue(node.label.contains("done"))
        // finishing the race opens the next unit
        XCTAssertTrue(app.descendants(matching: .any)["path.node.w1-acceleration"].label.contains("ready"))
    }

    func testSwitchingCourses() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()

        // seeded progress is in Physics Fundamentals
        XCTAssertTrue(app.descendants(matching: .any)["path.node.w1-race-meridian"].waitForExistence(timeout: 10))
        tap(app, "path.course")
        // one free world in total: Fundamentals has it, so Algebra's first world needs the unlock
        let algCard = app.descendants(matching: .any)["course.algebra-1"]
        XCTAssertTrue(algCard.waitForExistence(timeout: 5))
        XCTAssertTrue(algCard.label.contains("Unlock to play"), algCard.label)
        algCard.tap()
        let alg = app.descendants(matching: .any)["path.node.a1-expressions"]
        XCTAssertTrue(alg.waitForExistence(timeout: 5))
        XCTAssertFalse(alg.label.contains("ready"), "another course's first world is locked: \(alg.label)")
        XCTAssertTrue(app.descendants(matching: .any)["path.unlock"].exists, "it offers the unlock")
        XCTAssertFalse(app.descendants(matching: .any)["path.node.w1-speed"].exists, "only the chosen course is on the path")

        // and back again: the Fundamentals progress is still there
        tap(app, "path.course")
        tap(app, "course.physics-fundamentals")
        let race = app.descendants(matching: .any)["path.node.w1-race-meridian"]
        XCTAssertTrue(race.waitForExistence(timeout: 5))
        XCTAssertTrue(race.label.contains("ready"))
        XCTAssertTrue(app.descendants(matching: .any)["path.node.w1-speed"].label.contains("done"))
    }

    func testLessonCardsMakeYouRead() {
        let app = XCUIApplication()
        // real waits depend on the card's length (8–60 s); 8 s here keeps the test quick but leaves
        // time for the lesson to open on a busy simulator
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-read-seconds", "8"]
        app.launch()
        tap(app, "path.node.w1-speed")
        let reading = app.descendants(matching: .any)["lesson.reading"]
        XCTAssertTrue(reading.waitForExistence(timeout: 5), "the card should start locked")
        XCTAssertFalse(app.descendants(matching: .any)["lesson.continue"].exists, "no Continue while reading")
        let cont = app.descendants(matching: .any)["lesson.continue"]
        XCTAssertTrue(cont.waitForExistence(timeout: 12), "Continue appears once the time is up")
        cont.tap()
        // the second card starts its own timer
        XCTAssertTrue(reading.waitForExistence(timeout: 3))
        XCTAssertFalse(app.descendants(matching: .any)["lesson.continue"].exists)
    }

    func testWrongAnswersGiveHintsThenANewVersion() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()
        // replay the first lesson (done in the seeded progress): cards, the self-driving sprint, then the check
        tap(app, "path.node.w1-speed")
        tap(app, "lesson.continue"); tap(app, "lesson.continue")
        answerNumber(app, "25"); tap(app, "lesson.continue")   // the prediction
        let results = app.descendants(matching: .any)["results.title"]
        XCTAssertTrue(results.waitForExistence(timeout: 90), "the sprint never finished")
        tap(app, "results.continue")

        let prompt = app.descendants(matching: .any)["question.prompt"]
        XCTAssertTrue(prompt.waitForExistence(timeout: 5))
        let first = prompt.label
        // two misses: a hint each time, and no way to move on
        answerNumber(app, "1")
        let hint = app.descendants(matching: .any)["question.hint"]
        XCTAssertTrue(hint.waitForExistence(timeout: 5))
        XCTAssertTrue(hint.label.contains("2 tries left") && hint.label.contains("distance ÷ time"), hint.label)
        XCTAssertFalse(app.descendants(matching: .any)["question.continue"].exists)
        clearAndAnswer(app, "2")
        XCTAssertTrue(app.descendants(matching: .any)["question.hint"].label.contains("1 try left"))
        // third miss: the worked solution, then a new version of the question
        clearAndAnswer(app, "3")
        let solution = app.descendants(matching: .any)["question.solution"]
        XCTAssertTrue(solution.waitForExistence(timeout: 5))
        XCTAssertTrue(solution.staticTexts.matching(NSPredicate(format: "label CONTAINS '1,700 ÷ 20 = 85'")).firstMatch.exists, "the worked solution is shown")
        XCTAssertFalse(app.descendants(matching: .any)["question.continue"].exists, "no moving on after three misses")
        attach(app, "solution after three misses")
        // watch it worked out: the steps appear one after another, then it can be replayed
        tap(app, "question.watch")
        XCTAssertTrue(app.descendants(matching: .any)["worked.step.0"].waitForExistence(timeout: 5))
        let next = app.descendants(matching: .any)["worked.next"]
        for _ in 0..<12 where next.exists { next.tap() }
        XCTAssertTrue(app.descendants(matching: .any)["worked.again"].waitForExistence(timeout: 5), "every step shown")
        attach(app, "worked example")
        tap(app, "worked.done")
        tap(app, "question.newVersion")
        XCTAssertTrue(prompt.waitForExistence(timeout: 5))
        XCTAssertNotEqual(prompt.label, first, "the new version has different numbers")
        XCTAssertFalse(app.descendants(matching: .any)["question.hint"].exists, "fresh tries")
    }

    private func clearAndAnswer(_ app: XCUIApplication, _ value: String) {
        app.descendants(matching: .any)["question.number"].tap()   // the box is cleared after each miss
        app.typeText(value)
        submitNumber(app)
    }

    func testTimedRunUsesTheNumberYouType() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-start", "algebra-1"]
        app.launch()
        tap(app, "path.node.a1-expressions")
        tap(app, "lesson.continue"); tap(app, "lesson.continue")
        // 600 m in 20 s: type the speed and send it with the button above the number pad
        tap(app, "question.number")
        app.typeText("30")
        let send = app.descendants(matching: .any)["keyboard.submit"]
        if send.waitForExistence(timeout: 3) { send.tap() } else { tap(app, "activity.go") }   // no on-screen pad with a hardware keyboard
        let results = app.descendants(matching: .any)["results.title"]
        XCTAssertTrue(results.waitForExistence(timeout: 60), "the timed run never finished")
        XCTAssertEqual(results.label, "Activity complete!")
        XCTAssertTrue(app.staticTexts["You chose 30.0 m/s. The car covered 600 m in " + "20.0" + "0 s."].exists
                      || app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH 'You chose 30.0 m/s'")).count > 0,
                      "the car should use exactly the typed speed")
        attach(app, "timed run results")
    }

    func testLessonsEarnTicketsForLockedTracks() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]   // three lessons done: three tickets
        app.launch()
        tap(app, "path.garage")
        let tickets = app.descendants(matching: .any)["garage.tickets"]
        XCTAssertTrue(tickets.waitForExistence(timeout: 5))
        XCTAssertTrue(tickets.label.contains("3 race tickets"), tickets.label)
        // a locked track: spend a ticket on it
        let lava = app.descendants(matching: .any)["track.lava-gorge-2"]
        XCTAssertTrue(lava.waitForExistence(timeout: 5))
        lava.tap()
        let use = app.buttons["Race Lava Gorge (1 ticket)"]
        XCTAssertTrue(use.waitForExistence(timeout: 5), "should ask before using a ticket")
        use.tap()
        XCTAssertTrue(app.descendants(matching: .any)["race.start"].waitForExistence(timeout: 10), "the race should open")
        app.descendants(matching: .any)["race.start"].tap()
        XCTAssertTrue(app.descendants(matching: .any)["race.time"].waitForExistence(timeout: 10))
    }

    func testParentalGateBlocksTheDashboard() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()
        tap(app, "path.parents")
        XCTAssertTrue(app.descendants(matching: .any)["gate.hold"].waitForExistence(timeout: 5))
        // a quick tap is not enough
        app.descendants(matching: .any)["gate.hold"].tap()
        XCTAssertFalse(app.descendants(matching: .any)["gate.problem"].exists)
        app.descendants(matching: .any)["gate.hold"].press(forDuration: 2.5)
        XCTAssertTrue(app.descendants(matching: .any)["gate.problem"].waitForExistence(timeout: 3))
        // a wrong answer gives a new problem and no dashboard
        tap(app, "question.number"); app.typeText("1"); tap(app, "gate.submit")
        XCTAssertFalse(app.staticTexts["Parent dashboard"].exists)
    }

    func testFormulaBookCollectsFinishedLessons() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]   // three Fundamentals lessons done
        app.launch()
        tap(app, "path.book")
        let count = app.descendants(matching: .any)["book.count"]
        XCTAssertTrue(count.waitForExistence(timeout: 5))
        XCTAssertTrue(count.label.contains("3 of"), count.label)
        XCTAssertTrue(app.descendants(matching: .any)["book.page.w1-speed"].exists, "a finished lesson has a page")
        tap(app, "book.practise.w1-speed")
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label BEGINSWITH 'Practice'")).firstMatch.waitForExistence(timeout: 5),
                      "Practise should open a practice round")
    }

    func testEarnedBadgesAreAnnounced() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]   // three lessons done: "First lap"
        app.launch()
        let banner = app.descendants(matching: .any)["path.badgeBanner"]
        XCTAssertTrue(banner.waitForExistence(timeout: 5), "a new badge is announced on the map")
        banner.tap()
        let count = app.descendants(matching: .any)["badges.count"]
        XCTAssertTrue(count.waitForExistence(timeout: 5))
        XCTAssertTrue(count.label.hasPrefix("1 of"), count.label)
        XCTAssertTrue(app.descendants(matching: .any)["badge.first-lesson"].label.contains("Earned"))
        // seen once: not announced again
        tap(app, "badges.close")
        XCTAssertFalse(banner.waitForExistence(timeout: 2))
    }

    func testDailyGoalRingAndSetting() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()
        let ring = app.descendants(matching: .any)["stats.goal"]
        XCTAssertTrue(ring.waitForExistence(timeout: 5))
        XCTAssertTrue(ring.label.contains("Today 0 of 40 XP goal"), ring.label)
        tap(app, "path.settings")
        let goal = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'XP each day'")).firstMatch
        XCTAssertTrue(app.descendants(matching: .any)["settings.mode"].waitForExistence(timeout: 5))
        let list = app.collectionViews.firstMatch
        for _ in 0..<4 where !goal.exists { list.swipeUp() }   // the settings list only builds rows near the screen
        XCTAssertTrue(goal.waitForExistence(timeout: 3), "the goal can be changed in Settings")
    }

    func testMistakesComeBackToFix() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-mistakes"]
        app.launch()
        let card = app.descendants(matching: .any)["path.mistakes"]
        XCTAssertTrue(card.waitForExistence(timeout: 5), "missed questions are offered on the map")
        XCTAssertTrue(card.label.contains("3 to fix"), card.label)
        card.tap()
        XCTAssertTrue(app.staticTexts["Fix your mistakes"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.descendants(matching: .any)["practice.close"].exists)
    }

    func testBossRaceStartsWithAPitStop() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-boss"]
        app.launch()
        let node = app.descendants(matching: .any)["path.node.w1-race-drag"]
        XCTAssertTrue(node.waitForExistence(timeout: 5))
        XCTAssertTrue(node.label.hasPrefix("Boss race"), node.label)
        node.tap()
        XCTAssertTrue(app.descendants(matching: .any)["race.boss"].waitForExistence(timeout: 5))
        tap(app, "race.pitStop")
        XCTAssertTrue(app.descendants(matching: .any)["pit.bonus"].waitForExistence(timeout: 5), "the pit stop opens")
        XCTAssertTrue(app.descendants(matching: .any)["question.prompt"].exists)
    }

    func testWeeklyChallengeOpensItsTrack() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()
        tap(app, "path.weekly")
        XCTAssertTrue(app.descendants(matching: .any)["race.weekly"].waitForExistence(timeout: 5), "the weekly challenge briefing opens")
        XCTAssertTrue(app.descendants(matching: .any)["race.start"].exists)
    }

    func testBadgePaintsExplainHowToUnlockThem() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()
        tap(app, "path.garage")
        let gold = app.descendants(matching: .any)["paint.gold-rush"]
        for _ in 0..<10 where !(gold.exists && gold.isHittable) { app.swipeUp(velocity: .slow) }
        XCTAssertTrue(gold.label.contains("locked"), gold.label)
        gold.tap()
        XCTAssertTrue(app.descendants(matching: .any)["paint.lockedNote"].waitForExistence(timeout: 3), "tapping a locked paint says which badge brings it")
        let red = app.descendants(matching: .any)["paint.racing-red"]
        red.tap()
        XCTAssertTrue(red.isSelected, "an open paint can be picked")
    }

    func testPlacementQuizSuggestsACourse() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest"]
        app.launch()
        tap(app, "onboarding.start")
        tap(app, "onboarding.next")
        tap(app, "onboarding.placement")
        tap(app, "placement.age.13 or 14")
        // the right answers are all choice 1 or 2; answer every question right
        for k in [1, 2, 2, 1, 1, 1] {
            let prompt = app.descendants(matching: .any)["placement.prompt"]
            XCTAssertTrue(prompt.waitForExistence(timeout: 5))
            tap(app, "placement.choice.\(k)")
            sleep(1)
        }
        let result = app.descendants(matching: .any)["placement.result"]
        XCTAssertTrue(result.waitForExistence(timeout: 5))
        XCTAssertEqual(result.label, "Physics Advanced")
        XCTAssertTrue(app.descendants(matching: .any)["placement.also"].exists, "strong algebra also suggests Algebra 1")
        tap(app, "placement.start")
        XCTAssertTrue(app.descendants(matching: .any)["onboarding.steering"].waitForExistence(timeout: 5))
    }

    /// Reads "forty-two" style numbers (the parental gate writes its sum in words).
    private func wordsToNumber(_ s: String) -> Int {
        let ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
                    "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
        let tens = ["twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90]
        return s.split(separator: "-").reduce(0) { n, w in n + (ones.firstIndex(of: String(w)) ?? tens[String(w)] ?? 0) }
    }

    private func passParentGate(_ app: XCUIApplication) {
        let hold = app.descendants(matching: .any)["gate.hold"]
        XCTAssertTrue(hold.waitForExistence(timeout: 5))
        hold.press(forDuration: 2.5)
        let problem = app.descendants(matching: .any)["gate.problem"]
        XCTAssertTrue(problem.waitForExistence(timeout: 3))
        let parts = problem.label.components(separatedBy: " times ")
        let answer = wordsToNumber(parts[0]) * wordsToNumber(parts[1])
        tap(app, "question.number"); app.typeText("\(answer)"); tap(app, "gate.submit")
    }

    func testDailyPlayLimitShowsABreakAndGrownUpsCanAddTime() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-timeup"]   // a 15-minute limit, 20 minutes played today
        app.launch()
        let title = app.descendants(matching: .any)["break.title"]
        XCTAssertTrue(title.waitForExistence(timeout: 8), "the break screen covers the map")
        attach(app, "break screen")
        tap(app, "break.extra")
        passParentGate(app)
        XCTAssertTrue(title.waitForNonExistence(timeout: 5), "15 more minutes (35 allowed, 20 played) opens the map again")
        XCTAssertTrue(app.descendants(matching: .any)["path.parents"].waitForExistence(timeout: 5))
        // the dashboard shows the limit and what's left
        tap(app, "path.parents")
        passParentGate(app)
        XCTAssertTrue(app.staticTexts["Parent dashboard"].waitForExistence(timeout: 5))
        let left = app.staticTexts.containing(NSPredicate(format: "label ENDSWITH 'minutes left today'")).firstMatch
        for _ in 0..<8 where !left.exists { app.swipeUp() }
        XCTAssertTrue(left.exists, "the play limit section says how much is left")
    }

    func testParentsCanEraseEverything() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-mistakes", "-uitest-focus"]
        app.launch()
        tap(app, "path.parents")
        passParentGate(app)
        XCTAssertTrue(app.staticTexts["Parent dashboard"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Units of speed, 58% right'")).firstMatch.exists, "the hardest topic is named")
        XCTAssertTrue(app.descendants(matching: .any)["parent.weekHeadline"].exists, "the This week card is on the dashboard")
        XCTAssertTrue(app.descendants(matching: .any)["parent.calendar"].exists, "the five-week calendar is on the dashboard")
        let erase = app.descendants(matching: .any)["parent.eraseAll"]
        for _ in 0..<8 where !(erase.exists && erase.isHittable) { app.swipeUp() }
        erase.tap()
        // nothing is erased until the confirmation's own button is pressed
        XCTAssertTrue(app.staticTexts["Parent dashboard"].exists)
        let confirm = app.buttons.matching(NSPredicate(format: "label == 'Erase everything' AND identifier == ''")).firstMatch
        XCTAssertTrue(confirm.waitForExistence(timeout: 3), "a confirmation asks first")
        confirm.tap()
        XCTAssertTrue(app.descendants(matching: .any)["onboarding.start"].waitForExistence(timeout: 5), "back to the title screen")
    }

    func testPlayersEachHaveTheirOwnProgress() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-players"]   // Sam (one lesson done) and Ravi (new)
        app.launch()
        XCTAssertTrue(app.staticTexts["Who's playing?"].waitForExistence(timeout: 5), "two players: the picker comes first")
        tap(app, "players.choose.p2")
        assertOnScreen(app, "onboarding.start")   // Ravi hasn't started yet
        tap(app, "onboarding.switchPlayer")
        tap(app, "players.choose.p1")
        assertOnScreen(app, "path.player")   // Sam is back on the map
        let picker = app.staticTexts["Who's playing?"]
        for _ in 0..<10 where picker.exists { usleep(200_000) }
        XCTAssertTrue(app.descendants(matching: .any)["path.player"].label.contains("Sam"), app.descendants(matching: .any)["path.player"].label)
        tap(app, "path.parents")
        passParentGate(app)
        XCTAssertTrue(app.staticTexts["Showing Sam's progress"].waitForExistence(timeout: 5))
        let make = app.descendants(matching: .any)["parent.makeSheet"]
        XCTAssertTrue(make.waitForExistence(timeout: 3), "Sam has finished a lesson: a practice sheet can be made")
        make.tap()
        XCTAssertTrue(app.descendants(matching: .any)["parent.shareSheet"].waitForExistence(timeout: 10), "the PDF is ready to print or share")
        let field = app.descendants(matching: .any)["players.newName"]
        for _ in 0..<10 where !(field.exists && field.isHittable) { app.swipeUp() }
        field.tap()
        field.typeText("Ana")
        tap(app, "players.add")
        XCTAssertTrue(app.descendants(matching: .any)["players.rename.p3"].waitForExistence(timeout: 3), "the new player is listed")
        XCTAssertTrue(app.descendants(matching: .any)["players.summary.p1"].label.contains("30 XP"), "each player has a summary line")
        XCTAssertTrue(app.descendants(matching: .any)["players.summary.p3"].label.contains("not started"))
    }

    func testPuzzleOfTheDayOpensFromTheMap() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-focus"]   // speed and units met: puzzles open
        app.launch()
        let card = app.descendants(matching: .any)["path.puzzle"]
        XCTAssertTrue(card.waitForExistence(timeout: 5))
        card.tap()
        XCTAssertTrue(app.staticTexts["Puzzle of the day"].waitForExistence(timeout: 5))
        assertOnScreen(app, "question.number")
        tap(app, "practice.close")
        XCTAssertTrue(app.descendants(matching: .any)["path.puzzle"].waitForExistence(timeout: 5))   // not finished, so it's still waiting on the map
    }

    func testPitStopSprintScoresAndKeepsABest() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-sprint-seconds", "18"]
        app.launch()
        let card = app.descendants(matching: .any)["path.sprint"]
        XCTAssertTrue(card.waitForExistence(timeout: 5))
        for _ in 0..<4 where !card.isHittable { app.swipeUp() }
        card.tap()
        tap(app, "sprint.go")
        // three right answers, then one wrong one (which shows its working)
        for _ in 0..<3 {
            let right = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'sprint.choice.' AND value == 'answer'")).firstMatch
            XCTAssertTrue(right.waitForExistence(timeout: 3))
            right.tap()
        }
        XCTAssertEqual(app.descendants(matching: .any)["sprint.score"].label, "3")
        app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'sprint.choice.' AND value != 'answer'")).firstMatch.tap()
        XCTAssertTrue(app.descendants(matching: .any)["sprint.working"].waitForExistence(timeout: 3), "a miss shows how to work it out")
        let result = app.descendants(matching: .any)["sprint.result"]
        XCTAssertTrue(result.waitForExistence(timeout: 25), "the round ends when the clock runs out")
        XCTAssertTrue(result.label.contains("New best: 3"), result.label)
        XCTAssertTrue(app.descendants(matching: .any)["sprint.xp"].label.contains("+6 XP"))
        XCTAssertTrue(app.descendants(matching: .any)["sprint.missed"].exists)
        tap(app, "sprint.done")
        XCTAssertTrue(card.waitForExistence(timeout: 5))
        XCTAssertTrue(card.label.contains("Your best: 3"), card.label)
    }

    func testSprintFamilyBoardListsEveryPlayer() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-players", "-uitest-sprint-seconds", "6"]   // Sam and Ravi share the device
        app.launch()
        tap(app, "players.choose.p1")
        let card = app.descendants(matching: .any)["path.sprint"]
        XCTAssertTrue(card.waitForExistence(timeout: 5))
        for _ in 0..<4 where !card.isHittable { app.swipeUp() }
        card.tap()
        tap(app, "sprint.go")
        let right = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'sprint.choice.' AND value == 'answer'")).firstMatch
        XCTAssertTrue(right.waitForExistence(timeout: 3))
        right.tap()
        let board = app.descendants(matching: .any)["sprint.family"]
        XCTAssertTrue(board.waitForExistence(timeout: 15), "with two players, the end screen shows a family board")
        XCTAssertTrue(app.staticTexts["Sam"].exists)
        XCTAssertTrue(app.staticTexts["Not played yet: Ravi"].exists)
    }

    func testFormulaBookTryItMovesTheAnswer() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]   // "What is speed?" done
        app.launch()
        tap(app, "path.book")
        tap(app, "book.try.w1-speed")
        let result = app.descendants(matching: .any).matching(identifier: "explorer.result").firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 5))
        XCTAssertTrue(result.label.contains("200 m"), result.label)   // 20 m/s for 10 s
        app.sliders["explorer.slider.t"].adjust(toNormalizedSliderPosition: 1)
        XCTAssertTrue(result.label.contains("1,200 m"), result.label)   // 20 m/s for 60 s
        attach(app, "Try it")
        tap(app, "explorer.done")
    }

    func testLabExperimentsComparePredictionWithTheRun() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-experiments"]
        app.launch()
        // ledge jump: 20 m/s off a 10 m ledge lands about 28.6 m out
        tap(app, "question.number")
        app.typeText("28")
        tap(app, "keyboard.submit")
        let result = app.descendants(matching: .any)["experiments.result"]
        XCTAssertTrue(result.waitForExistence(timeout: 10))
        XCTAssertTrue(result.label.contains("Great prediction") && result.label.contains("28.57"), result.label)
        attach(app, "ledge jump")
        // corner: 20 m/s round a 40 m corner on full grip is just too fast (limit 19.8 m/s)
        tap(app, "experiments.pick.corner")
        tap(app, "experiments.choice.true")
        tap(app, "experiments.run")
        XCTAssertTrue(result.waitForExistence(timeout: 10))
        XCTAssertTrue(result.label.contains("slid wide") && result.label.contains("Not this time"), result.label)
        attach(app, "corner")
    }

    func testWorldCertificateCanBeSharedFromTheDashboard() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-world-done"]
        app.launch()
        tap(app, "path.parents")
        passParentGate(app)
        let share = app.descendants(matching: .any)["certificate.share.w:speed-street"]
        for _ in 0..<6 where !(share.exists && share.isHittable) { app.swipeUp() }
        XCTAssertTrue(share.exists, "a finished world has a shareable certificate")
    }

    func testGlossarySearchesEveryCourse() {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-seed-race"]
        app.launch()
        tap(app, "path.book")
        let tab = app.segmentedControls["book.tab"]
        XCTAssertTrue(tab.waitForExistence(timeout: 5))
        tab.buttons["Glossary"].tap()
        XCTAssertTrue(app.descendants(matching: .any)["glossary.speed"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.descendants(matching: .any)["glossary.speed"].label.contains("Learned"), "a finished lesson's topic is marked learned")
        tap(app, "book.search"); app.typeText("slope")
        XCTAssertTrue(app.descendants(matching: .any)["glossary.alg-slope"].waitForExistence(timeout: 3) || app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'glossary.' AND label CONTAINS[c] 'slope'")).firstMatch.exists,
                      "search finds topics from other courses")
        XCTAssertFalse(app.descendants(matching: .any)["glossary.speed"].exists)
    }

    /// Apple's accessibility audit on the main screens (labels, hit areas, clipped text, contrast).
    func testAccessibilityAudit() throws {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-boss", "-uitest-mistakes"]
        app.launch()
        XCTAssertTrue(app.descendants(matching: .any)["path.mistakes"].waitForExistence(timeout: 8))
        // the new-badge banner sits over the map for a few seconds; audit the map itself
        let banner = app.descendants(matching: .any)["path.badgeBanner"]
        XCTWaiter().wait(for: [XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: banner)], timeout: 10)
        try audit(app, "map")
        tap(app, "path.node.w1-race-drag")
        XCTAssertTrue(app.descendants(matching: .any)["race.boss"].waitForExistence(timeout: 5))
        try audit(app, "boss briefing")
        tap(app, "race.pitStop")
        XCTAssertTrue(app.descendants(matching: .any)["question.prompt"].waitForExistence(timeout: 5))
        try audit(app, "pit stop")
    }

    func testAccessibilityAuditOfNewerScreens() throws {
        let app = XCUIApplication()
        app.launchArguments = ["-uitest", "-uitest-players"]
        app.launch()
        XCTAssertTrue(app.staticTexts["Who's playing?"].waitForExistence(timeout: 5))
        try audit(app, "who's playing")
        tap(app, "players.choose.p1")
        let picker = app.staticTexts["Who's playing?"]
        for _ in 0..<10 where picker.exists { usleep(200_000) }
        tap(app, "path.book")
        tap(app, "book.try.w1-speed")
        XCTAssertTrue(app.descendants(matching: .any).matching(identifier: "explorer.result").firstMatch.waitForExistence(timeout: 5))
        try audit(app, "try it")
        tap(app, "explorer.done")
        tap(app, "book.close")
        app.terminate()
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-focus"]
        app.launch()
        tap(app, "path.puzzle")
        XCTAssertTrue(app.descendants(matching: .any)["question.number"].waitForExistence(timeout: 5))
        try audit(app, "puzzle")
        app.terminate()
        app.launchArguments = ["-uitest", "-uitest-seed-race", "-uitest-experiments"]
        app.launch()
        XCTAssertTrue(app.descendants(matching: .any)["experiments.run"].waitForExistence(timeout: 5))
        try audit(app, "experiments")
    }

    private func audit(_ app: XCUIApplication, _ screen: String) throws {
        // Contrast is left out: its pixel sampling flips between runs on the same screen (white text
        // on the dark question card passed one run and failed the next). Contrast fixes it found
        // (course pill, badge banner, map labels, disabled buttons) are in the app.
        try app.performAccessibilityAudit(for: XCUIAccessibilityAuditType.all.subtracting(.contrast)) { issue in
            print("AUDIT [\(screen)] \(issue.auditType) | \(issue.compactDescription) | \(issue.element?.identifier ?? "-") \(issue.element?.label ?? "-")")
            // titles grow with the text size but stop at 1.5× so a phone in landscape still fits
            if issue.auditType == .dynamicType, issue.compactDescription.contains("partially") { return true }
            return false
        }
    }
}
