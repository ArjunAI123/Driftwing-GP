# Car Handling, Drift & Nitro Notes (Comparing Both Codebases)

This note captures the best ideas from PR #5 (`7f97717`, the single-page Driftwing GP codebase) alongside an analysis of the TypeScript vehicle model in `src/car/physics.ts`, so we can keep the best mechanics once PR #4 merges cleanly.

---

## 1. Why the TypeScript car handling felt "wonky" vs. PR #5's physics

### TypeScript (`src/car/physics.ts` — bicycle + load-transfer model)
**Strengths:**
- Real suspension heave/pitch/roll, gears/RPM, surface grip differences (asphalt, gravel, grass, water), and car-by-car weight/power/drivetrain (`RWD`/`AWD`/`FWD`) tuning.
- Fully unit-tested in Node (`1/120 s` fixed step) and integrated with the 10-city world tour and PR #4's gameplay contract.

**Why it felt wonky:**
1. **Stiff drift snap / fighting the driver:** `driftMode` only latches above `0.17 rad` slip, then applies a strong PD torque controller (`-(target - slip) * 16 + slipRate * 2.2`) at the *same time* countersteer stability assist adds `slip * 0.85` to the front wheels. That creates a sudden snap into/out of drift and makes steering feel like it is wrestling your inputs.
2. **Abrupt grip drop on keyboard:** Keyboard steering winds slowly (`2.6` vs `5.2` return), while `tyreCurve` peaks early (`0.1 rad`), so tapping left/right at speed can oscillate between understeer and sudden oversteer.
3. **No player-controlled nitro yet:** `Vehicle.boost` only fires automatically after a clean glide landing; drifting does not yet charge a player-triggered boost bar (planned in PR #4's `docs/GAMEPLAY.md` Package A).
4. **Wall contact scrubs/bounces harder** than the arcade wall-slide in PR #5.

### PR #5 (`src/game.html` — pure arcade model)
**Strengths:**
- **Very predictable steering & shallow, controllable drifts:** Speed-scaled yaw rate (`yawMax(vf) = 2.7 / (1 + v/26) + 0.45`) with smooth exponential lateral velocity damping (`vl * exp(-grip * dt)`) and a hard lateral-slide cap (`maxSlide`) so the car never spins out unexpectedly.
- **Forgiving wall sliding:** Touching a wall smoothly aligns the nose back along the track tangent (`ka = dt * 3.2 * into`) with minimal speed penalty unless you hit head-on.
- **Active wing gliding:** In flight, steering banks/yaws the car, throttle dives to build speed, and brake pitches up to climb/trade speed for altitude, with boost rings in the air.

**Weaknesses:**
- Too bare-bones for the world tour: no suspension pitch/roll, no surface physics, no drivetrain differences, and **drift-charged nitro was only written as a spec in `CLAUDE.md` — it was not implemented in `src/game.html` yet.**

---

## 2. Recommended Choice: Hybrid Handling in TypeScript

Keep the **TypeScript engine** (world tour, 10 cities, suspension, gears, surfaces, tests), and adopt the **arcade feel + friend's nitro ideas** on top of `src/car/physics.ts`:

1. **Smooth, controllable drift (fix the wonkiness):**
   - Lower drift entry friction / ease the `driftMode` blend smoothly instead of snapping at `0.17 rad`.
   - Reduce the fighting between the drift yaw PD controller and front-wheel countersteer assist; cap maximum slip angle cleanly (inspired by PR #5's `maxSlide`) so holding a slide around a hairpin feels natural on both keyboard and gamepad.
   - Use PR #4's `steerRate` and `padSteerSensitivity` hooks so keyboard steering feels snappy without twitchiness.
   - Adopt PR #5's gentler tangent-alignment wall slide so brushing a barrier doesn't spin or kill momentum unfairly.

2. **Drift-charged Nitro (`N` key + touch/controller button):**
   - Drifting fills a **nitro meter** (`0..1`): longer, faster, and cleaner drifts fill it faster (aligns with both the friend's idea and PR #4's `docs/GAMEPLAY.md` boost bar).
   - Pressing **`N`** (plus Shift/Space/gamepad/touch button) fires nitro for a speed & acceleration boost and drains the meter smoothly.
   - Keep the boost deterministic (`DT = 1/120`, no `Math.random()`).
   - Add strong sensory feedback: **HUD nitro gauge**, **FOV kick**, **exhaust flames / boost trail**, **subtle camera shake**, and **boost sound**.

3. **Wing gliding & ramps:**
   - Keep PR #4's planned free ramp/gate wing launches + air steering & diving (matching PR #5's dive-for-speed / climb-for-lift feel) and clean-landing boost bonus.

4. **Visual & presentation ideas worth keeping from PR #5:**
   - Clearcoat car paint with environment reflections and distinct glass/chrome/carbon/rubber materials.
   - Working glowing headlights, tail lights, and brighter brake lights.
   - Thicker tyre smoke and drift sparks while sliding, plus impact sparks.
   - Showroom-style garage lighting with a reflective floor and slow camera orbit.
   - Sleeker, lower, wider supercar / open-wheel F1-inspired original car silhouettes.
