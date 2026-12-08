# Course content tools

The worlds added in November 2026 (everything except each course's original world) are written
in these Python files and merged into `Packages/ApexKit/Sources/ApexLearn/Resources/curriculum.json`.

- `kit.py`: helpers for lessons, cards, activities (tested setups only) and questions. A numeric
  question is one template: its original numbers make the lesson's version and its ranges make the
  "same question, new numbers" retries. Every answer and retry is evaluated and must be clean.
- `algebra.py`, `fundamentals.py`, `intermediate.py`, `advanced.py`: one file per course.
- `build.py`: merges courses into the curriculum (rerunnable; same ids are replaced) and checks
  ids, concepts and unit structure.

```
cd ios/tools/content
python3 build.py ../../Packages/ApexKit/Sources/ApexLearn/Resources/curriculum.json algebra fundamentals intermediate advanced
../sync-playground.sh
```

Then run the package tests: they drive every lesson's activity and every race with the bot, and
check every question's new-number versions in Swift.
