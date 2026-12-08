#!/bin/sh
# Runs the shared package tests on a Mac (no Xcode needed).
# With only the Command Line Tools installed, Swift Testing's macro plugin sometimes fails to load
# ("plugin for module 'TestingMacros' not found") on a cold build. It is intermittent, so retry:
# each attempt keeps whatever already compiled. Xcode builds are not affected.
cd "$(dirname "$0")/../Packages/ApexKit" || exit 1
LOG="${TMPDIR:-/tmp}/apexkit-test.log"
for attempt in 1 2 3 4 5; do
  swift test -j 1 "$@" >"$LOG" 2>&1; status=$?
  if [ $status -eq 0 ] || ! grep -q "plugin for module 'TestingMacros' not found" "$LOG"; then
    cat "$LOG"; exit $status
  fi
  echo "test.sh: Swift Testing macro plugin failed to load (attempt $attempt), retrying" >&2
done
cat "$LOG"; exit $status
