from kit import *

S = "physics-advanced"
MASS = "Arcade physics: the game doesn't use the car's mass, so these sums treat it as 800 kg."
CONCEPTS = [
    ("pa-launch-components", "Launch components", "Splitting a launch velocity into horizontal and vertical parts."),
    ("pa-max-height", "Maximum height", "Time to the top = vᵧ ÷ g and maximum height = vᵧ² ÷ 2g."),
    ("pa-range", "Range", "Range = horizontal speed × time of flight; it depends on both components."),
    ("pa-time-of-flight", "Time of flight", "Time of flight from launch to landing, and using x = vₓt."),
    ("pa-friction-coeff", "Coefficient of friction", "Friction = μ × normal force; braking deceleration = μg."),
    ("pa-inclines", "Slopes", "Gravity's component along a slope: g × rise ÷ length."),
    ("pa-net-force", "Net force", "Adding forces with direction, then a = F_net ÷ m."),
    ("pa-terminal", "Terminal velocity", "When drag equals the driving force, acceleration stops; drag grows with v²."),
    ("pa-angular", "Angular velocity", "ω = v ÷ r, period T = 2πr ÷ v, and frequency."),
    ("pa-gforce", "g-forces", "Acceleration measured in multiples of g; cornering and braking g."),
    ("pa-banking", "Banked curves", "Tilting the road lets part of the normal force provide the inward force."),
    ("pa-max-corner", "Fastest safe corner", "Maximum cornering speed v = √(a_max × r) set by grip."),
    ("pa-gravitation", "Universal gravitation", "F = Gm₁m₂ ÷ r²: the inverse-square law."),
    ("pa-g-planets", "Gravity on other worlds", "g depends on a planet's mass and radius; weight changes, mass doesn't."),
    ("pa-orbits", "Orbits", "An orbit is falling around a planet: orbital speed and period."),
    ("pa-escape", "Escape velocity", "The speed needed to leave a planet's gravity for good."),
]

W2 = world("pa-launch-ridge", S, "Launch Ridge", "Projectiles at angles", "#4facfe", [
  ("v2u1", "Angled launches", [
    lesson("v2-components", "Launch components", "pa-launch-components", [
      card("Split the velocity", [
        "A projectile launched at an angle has a horizontal part vₓ and a vertical part vᵧ. Treat them separately.",
        "For a 3-4-5 launch angle (about 37°), vₓ = 0.8v and vᵧ = 0.6v."],
        formula="v² = vₓ² + vᵧ²", example="50 m/s at the 3-4-5 angle: vₓ = 40, vᵧ = 30"),
      card("Each part has its own rules", [
        "Horizontally nothing pushes (ignoring air), so vₓ stays constant. Vertically, gravity changes vᵧ by g every second.",
        "A horizontal launch, like driving off a mesa, simply has vᵧ = 0 at the start."],
        fact="Long jumpers take off at about 20°: lower than 45°, because running speed is easier to keep than to convert."),
    ], gap("Horizontal launch", "The car leaves the mesa horizontally, so all its speed is vₓ. Pick a speed between 50 and 80 m/s and find the lowest that clears 40 m."), [
      N("A launch at {5*k} m/s uses the 3-4-5 angle. What is the horizontal part vₓ?", "4*k", "vₓ = 0.8 × {5*k} = {4*k} m/s.", "vₓ = 0.8v for a 3-4-5 launch",
        dict(k=10), dict(k=(2, 20, 1)), unit="m/s"),
      N("A launch at {5*k} m/s uses the 3-4-5 angle. What is the vertical part vᵧ?", "3*k", "vᵧ = 0.6 × {5*k} = {3*k} m/s.", "vᵧ = 0.6v for a 3-4-5 launch",
        dict(k=10), dict(k=(2, 20, 1)), unit="m/s"),
      N("vₓ = {a} m/s and vᵧ = {b} m/s. What is the launch speed?", "sqrt(a^2+b^2)", "√({a}² + {b}²) = {sqrt(a^2+b^2)} m/s.", "v = √(vₓ² + vᵧ²)",
        dict(a=40, b=30), dict(a=(8, 60, 4), b=(6, 45, 3)), unit="m/s", where="abs(sqrt(a^2+b^2) - round(sqrt(a^2+b^2))) < 0.000001"),
      T("During flight (no air), the horizontal speed stays the same.", True, "No horizontal force, so vₓ is constant.", "What pushes sideways in the air?",
        alts=[("Gravity changes the horizontal speed of a projectile.", False, "Gravity only acts vertically."),
              ("A car driving off a cliff starts with zero vertical speed.", True, "It leaves horizontally.")]),
    ], importance=3),
    lesson("v2-height", "Maximum height", "pa-max-height", [
      card("Up, stop, down", [
        "Going up, gravity takes g off vᵧ every second. At the top vᵧ = 0, so the time to the top is vᵧ ÷ g.",
        "Using v² = u² + 2as with v = 0 gives the maximum height."],
        formula="t_top = vᵧ ÷ g    h_max = vᵧ² ÷ (2g)", example="vᵧ = 20 m/s on Earth (g = 10): t = 2 s, h = 400 ÷ 20 = 20 m"),
      card("Same up as down", [
        "Without air, the trip down takes as long as the trip up, and the projectile lands as fast as it left.",
        "On Planet Apex (g = 24) everything rises less and falls faster."],
        fact="Throw a ball up at 20 m/s on Planet Apex and it only rises 400 ÷ 48 ≈ 8.3 m."),
    ], mesa("How high, how long?", "Cruise control holds 70 m/s over the mesas. The game times each flight: gravity sets how long the car can stay up."), [
      N("vᵧ = {u} m/s on Earth (g = 10). How long until it reaches the top?", "u/10", "t = {u} ÷ 10 = {u/10} s.", "t_top = vᵧ ÷ g", dict(u=20), dict(u=(5, 50, 5)), unit="s"),
      N("vᵧ = {u} m/s on Earth (g = 10). What is the maximum height?", "u^2/20", "h = {u}² ÷ 20 = {u^2} ÷ 20 = {u^2/20} m.", "h_max = vᵧ² ÷ (2g)", dict(u=20), dict(u=(10, 50, 10)), unit="m"),
      N("On Planet Apex (g = 24), vᵧ = {u} m/s. What is the maximum height?", "u^2/48", "h = {u}² ÷ 48 = {u^2/48} m.", "h_max = vᵧ² ÷ (2g)",
        dict(u=24), dict(u=(12, 48, 12)), unit="m"),
      T("Without air, a ball takes as long to come down as to go up.", True, "The motion is symmetric.", "Up and down are mirror images.",
        alts=[("At the top of its flight, a ball's vertical speed is zero.", True, "It stops rising before it falls."),
              ("Doubling vᵧ doubles the maximum height.", False, "h = vᵧ² ÷ 2g: it's four times higher.")]),
    ], predict=est("v2-height-predict", "Guess how many seconds the car stays in the air on the first mesa jump.", "airtime", "s", "Gravity decides.")),
    race("v2-race-quarry", "Race: Quarry Hollow", "quarry-hollow-2", "The heap spiral, the pit jump and the scaffold zig-zag. Every jump is a projectile problem."),
  ]),
  ("v2u2", "Range", [
    lesson("v2-range", "Range", "pa-range", [
      card("How far it goes", [
        "Range is how far a projectile travels horizontally: vₓ × time of flight.",
        "Launching from flat ground, the time of flight is 2vᵧ ÷ g, so range = 2vₓvᵧ ÷ g."],
        formula="range = vₓ × t_flight = 2vₓvᵧ ÷ g", example="vₓ = 40, vᵧ = 30, g = 10: 2 × 40 × 30 ÷ 10 = 240 m"),
      card("The best angle", [
        "On flat ground with no air, 45° gives the longest range for a given launch speed.",
        "Drag changes that: real balls and cars go furthest at lower angles."],
        fact="Driving off a mesa, your range is just speed × airtime."),
    ], mesa("Measure the range", "Cruise control holds 70 m/s over the mesas. The game measures how far each jump carries."), [
      N("vₓ = {a} m/s and the flight lasts {t} s. What is the range?", "a*t", "range = {a} × {t} = {a*t} m.", "range = vₓ × time", dict(a=40, t=6), dict(a=(10, 60, 5), t=(1, 8, 1)), unit="m"),
      N("On flat ground (g = 10), vₓ = {a} and vᵧ = {b} m/s. What is the range?", "2*a*b/10", "2 × {a} × {b} ÷ 10 = {2*a*b/10} m.", "range = 2vₓvᵧ ÷ g",
        dict(a=40, b=30), dict(a=(10, 50, 5), b=(10, 40, 5)), unit="m"),
      C("On flat ground with no air, which angle gives the longest range?", ["45°", "30°", "60°", "90°"], 0, "45° balances vₓ and vᵧ best.", "Equal parts horizontal and vertical.",
        alts=[("Launching straight up (90°) gives a range of…", ["zero", "the maximum", "half the maximum", "it depends on mass"], 0, "No horizontal speed, so no range.")]),
      T("Doubling the launch speed (same angle) makes the range four times bigger.", True, "Both vₓ and vᵧ double, and range = 2vₓvᵧ ÷ g.", "Both parts double.",
        alts=[("Range doesn't depend on g.", False, "Stronger gravity shortens the flight, so the range."), ("A heavier projectile has a shorter range (no air).", False, "Mass doesn't appear in the formula.")]),
    ], predict=est("v2-range-predict", "At 70 m/s, guess how far the first mesa jump will carry the car.", "flightDistance", "m", "range = speed × airtime")),
    lesson("v2-flight", "Time of flight", "pa-time-of-flight", [
      card("Total time in the air", [
        "From flat ground, the time of flight is twice the time to the top: 2vᵧ ÷ g.",
        "From a height h with a horizontal launch, it's √(2h ÷ g), however fast you go sideways."],
        formula="t = 2vᵧ ÷ g    or    t = √(2h ÷ g)", example="vᵧ = 15, g = 10: t = 3 s"),
      card("Using the time", [
        "Once you know the time, horizontal distance is easy: x = vₓ × t.",
        "Choose a speed, know the time, predict where you land."],
        fact="Stunt drivers plan ramp jumps exactly like this."),
    ], timed(840, 24, "Hold vₓ for the whole flight", "Horizontal motion is steady: x = vₓt. Choose the steady speed that covers 840 m in exactly 24 s."), [
      N("vᵧ = {u} m/s from flat ground (g = 10). How long is the flight?", "2*u/10", "t = 2 × {u} ÷ 10 = {2*u/10} s.", "t = 2vᵧ ÷ g", dict(u=15), dict(u=(5, 50, 5)), unit="s"),
      N("A car drives off a {5*t^2} m drop horizontally (g = 10). How long is it in the air?", "t", "t = √(2 × {5*t^2} ÷ 10) = {t} s.", "t = √(2h ÷ g)", dict(t=2), dict(t=(1, 5, 0.5)), unit="s"),
      N("It flies for {t} s at vₓ = {v} m/s. How far does it go horizontally?", "v*t", "x = {v} × {t} = {v*t} m.", "x = vₓ × t", dict(t=2, v=35), dict(t=(1, 5, 0.5), v=(10, 60, 5)), unit="m"),
      T("Driving off a cliff faster makes the car stay in the air longer.", False, "Time depends only on the height and g; faster just lands further away.", "t = √(2h ÷ g)",
        alts=[("Two cars leaving the same cliff horizontally land at the same time.", True, "Same h, same g, same time."),
              ("On a planet with stronger gravity, the same jump is shorter in time.", True, "Bigger g, smaller t.")]),
    ]),
    race("v2-race-lava", "Race: Lava Gorge", "lava-gorge-2", "Hall hairpins, the volcano spiral and the lava glide. Miscalculate a jump and you sink."),
  ]),
])

W3 = world("pa-dynamics-dock", S, "Dynamics Dock", "Friction, slopes and net force", "#7b68ee", [
  ("v3u1", "Forces in detail", [
    lesson("v3-friction", "Coefficient of friction", "pa-friction-coeff", [
      card("μ, the grip number", [
        "Friction between two surfaces is μ times the normal force pushing them together. μ (mu) is the coefficient of friction.",
        "On a flat road the normal force is the weight, so friction = μmg and the best braking deceleration is μg."],
        formula="F = μ × m × g    a = μ × g", example="μ = 0.8, g = 10: a = 8 m/s²"),
      card("Different surfaces", [
        "Dry tarmac has μ around 0.8, wet tarmac about 0.5 and ice about 0.1.",
        "Lower μ means weaker braking and longer stopping distances: d = v² ÷ (2μg)."],
        fact="Race tyres can reach μ above 1, so they brake harder than gravity."),
    ], stopbox(28, 14, "Brake on the limit", "The car cruises at 28 m/s with its brakes right at the grip limit: 14 m/s². Work out v² ÷ (2a) to choose where they come on.", "v3-friction-predict"), [
      N("μ = {m} and g = 10. What is the best braking deceleration?", "m*10", "a = μg = {m} × 10 = {m*10} m/s².", "a = μ × g", dict(m=0.8), dict(m=(0.1, 1.2, 0.1)), unit="m/s²"),
      N("A {M} kg car on a road with μ = {m} (g = 10). What is the maximum friction force?", "m*M*10", "F = {m} × {M} × 10 = {m*M*10} N.", "F = μmg",
        dict(M=800, m=0.8), dict(M=(500, 1200, 100), m=(0.2, 1, 0.1)), unit="N"),
      N("At {v} m/s on a road with μ = {m} (g = 10), how far does a car need to stop?", "v^2/(2*m*10)", "d = {v}² ÷ (2 × {m} × 10) = {v^2} ÷ {2*m*10} = {v^2/(2*m*10)} m.", "d = v² ÷ (2μg)",
        dict(v=20, m=0.5), dict(v=(10, 40, 10), m=(0.2, 1, 0.1)), unit="m"),
      C("Which surface has the lowest coefficient of friction?", ["Ice", "Dry tarmac", "Rough concrete", "Race-tyre rubber on tarmac"], 0, "Ice is very slippery: μ ≈ 0.1.",
        "Low μ means slippery.", alts=[("Which gives the shortest stopping distance?", ["Dry tarmac (μ ≈ 0.8)", "Wet tarmac (μ ≈ 0.5)", "Snow (μ ≈ 0.3)", "Ice (μ ≈ 0.1)"], 0, "Highest μ, strongest braking.")]),
    ], importance=3),
    lesson("v3-slopes", "Slopes", "pa-inclines", [
      card("Gravity along a slope", [
        "On a slope, only part of gravity pulls you along it. For a slope that rises 1 m for every 5 m along it, that part is g × 1 ÷ 5.",
        "Steeper slopes take a bigger share of g."],
        formula="a along slope = g × rise ÷ length", example="g = 10, rise 1 in 5: a = 2 m/s²"),
      card("Down and up", [
        "Rolling down, the slope speeds you up; driving up, it slows you down.",
        "Ignoring friction, the speed at the bottom only depends on the height: v = √(2gh)."],
        formula="v = √(2gh)", fact="The pyramid glide is a slope you take through the air."),
    ], glide("Ride the slope down", "Cruise control takes you up the pyramid. Diving down is like rolling down a slope: height becomes speed."), [
      N("A slope rises {r} m for every {L} m along it (g = 10). What is the acceleration down it?", "10*r/L", "a = 10 × {r} ÷ {L} = {10*r/L} m/s².", "a = g × rise ÷ length",
        dict(r=1, L=5), dict(r=(1, 4, 1), L=(5, 20, 5)), unit="m/s²", where="r < L"),
      N("Ignoring friction, how fast is a car after rolling down a {h} m high slope (g = 10)?", "sqrt(20*h)", "v = √(2 × 10 × {h}) = {sqrt(20*h)} m/s.", "v = √(2gh)",
        dict(h=5), dict(h=(5, 125, 5)), unit="m/s", where="abs(sqrt(20*h) - round(sqrt(20*h))) < 0.000001"),
      C("Making a slope steeper makes the acceleration down it…", ["bigger", "smaller", "the same", "zero"], 0, "A bigger share of gravity pulls along it.", "More rise per length.",
        alts=[("On a flat road, the part of gravity pulling you along is…", ["zero", "g", "half of g", "2g"], 0, "No rise, no component along the road.")]),
      T("Ignoring friction, the speed at the bottom of a slope depends only on its height.", True, "mgh = ½mv² doesn't care about the angle.", "v = √(2gh)",
        alts=[("A steeper slope of the same height gives a faster finish (no friction).", False, "Same height, same final speed: it just gets there sooner."),
              ("Driving uphill, gravity slows you down.", True, "Its component points back down the slope.")]),
    ], predict=est("v3-slopes-predict", "Guess how much speed the glider gains coming down from the pyramid.", "speedGain", "m/s", "Height becomes speed.")),
    race("v3-race-gus", "Race: Gus Loop", "gus-loop", "A face-shaped loop through a giant junk-food feast. Friction keeps you on the road."),
  ]),
  ("v3u2", "Motion with forces", [
    lesson("v3-netforce", "Net force", "pa-net-force", [
      card("Add forces with direction", [
        "Forces in the same direction add; opposite forces subtract. The result is the net force.",
        "Then Newton's second law gives the acceleration: a = F_net ÷ m."],
        formula="F_net = F_engine − F_drag − F_friction    a = F_net ÷ m", example="10,000 N push, 2,000 N drag, 800 kg: a = 8,000 ÷ 800 = 10 m/s²", label=MASS),
      card("Changing net force", [
        "As a car speeds up, drag grows, so the net force shrinks and the acceleration fades.",
        "That's why your speed–time graph curves over instead of staying straight."],
        fact="Measure the slope early and late on the graph and you'll see the acceleration fall."),
    ], launch(55, "Feel the net force fade", "The car launches from rest to 55 m/s. Early on the net force is huge; as drag builds, it shrinks."), [
      N("Engine {f} N forwards, drag {d} N backwards, mass {m} kg. What is the acceleration?", "(f-d)/m", "a = ({f} − {d}) ÷ {m} = {(f-d)/m} m/s².", "a = F_net ÷ m",
        dict(f=10000, d=2000, m=800), dict(f=(4000, 12000, 1000), d=(500, 3000, 500), m=(500, 1000, 100)), unit="m/s²"),
      N("Forces of {a} N east, {b} N east and {c} N west act on a box. What is the net force east?", "a+b-c", "{a} + {b} − {c} = {a+b-c} N east.", "Same direction adds, opposite subtracts.",
        dict(a=30, b=20, c=15), dict(a=(10, 60, 5), b=(10, 60, 5), c=(5, 40, 5)), unit="N", where="a+b > c"),
      N("An {m} kg car needs an acceleration of {a} m/s² while {d} N of drag acts. How much engine force is needed?", "m*a+d", "F = m × a + drag = {m*a} + {d} = {m*a+d} N.",
        "Engine force must cover drag and still give F_net = ma.", dict(m=800, a=5, d=1000), dict(m=(500, 1200, 100), a=(1, 10, 1), d=(500, 3000, 500)), unit="N"),
      T("If drag equals the engine force, the car keeps accelerating.", False, "Net force is zero, so the acceleration is zero: steady speed.", "F_net = 0 means a = 0.",
        alts=[("A bigger mass with the same net force accelerates less.", True, "a = F ÷ m."),
              ("Net force is found by adding forces with their directions.", True, "Opposite forces subtract.")]),
    ], predict=est("v3-netforce-predict", "Guess the car's acceleration off the line, while drag is still tiny.", "accel", "m/s²", "a = F_net ÷ m")),
    lesson("v3-terminal", "Terminal velocity", "pa-terminal", [
      card("When acceleration stops", [
        "Drag grows with the square of speed. Eventually it matches the driving force and the net force is zero: the speed stops rising.",
        "That top speed is the terminal velocity."],
        formula="drag = k × v²; at terminal velocity, k v² = F_drive", example="F = 7,200 N and k = 1: v = √7,200 ≈ 85 m/s"),
      card("Falling objects", [
        "A skydiver speeds up until drag equals their weight, then falls steadily at about 55 m/s.",
        "Opening a parachute makes k much bigger, so the terminal velocity drops to a safe 5 m/s or so."],
        fact="Your car's top speed on the Drag Strip is its terminal velocity."),
    ], sprint("Reach terminal velocity", "The car runs the 1,700 m Drag Strip. Watch its speed rise, then flatten out as drag catches up with the engine."), [
      N("Drag is k × v² with k = {k}. At what speed does drag reach {k*v^2} N?", "v", "k v² = {k*v^2}, so v² = {v^2} and v = {v} m/s.", "v = √(F ÷ k)",
        dict(k=2, v=40), dict(k=(1, 5, 1), v=(10, 80, 10)), unit="m/s"),
      N("Drag is {k}v². What is the drag at {v} m/s?", "k*v^2", "{k} × {v}² = {k*v^2} N.", "drag = k × v²", dict(k=1.5, v=20), dict(k=(0.5, 3, 0.5), v=(10, 60, 10)), unit="N"),
      C("Doubling speed makes drag (∝ v²)…", ["4 times bigger", "2 times bigger", "the same", "half as big"], 0, "Drag goes with speed squared: 2² = 4.", "Drag depends on v².",
        alts=[("Tripling speed makes drag (∝ v²)…", ["9 times bigger", "3 times bigger", "6 times bigger", "the same"], 0, "3² = 9.")]),
      T("At terminal velocity the net force is zero.", True, "Drag balances the driving force, so a = 0.", "Steady speed means balanced forces.",
        alts=[("Opening a parachute raises your terminal velocity.", False, "It increases drag, lowering it."), ("Drag grows faster than speed does.", True, "It goes with v².")]),
    ], predict=est("v3-terminal-predict", "Guess the car's terminal velocity (its top speed on the strip).", "topSpeed", "m/s", "Where drag balances the engine.")),
    race("v3-race-skybazaar", "Race: Sky Bazaar", "sky-bazaar", "Rope bridges, island jumps and the minaret corkscrew. Net force wins races."),
  ]),
])

W4 = world("pa-rotation-ring", S, "Rotation Ring", "Turning, g-force and banking", "#00c9a7", [
  ("v4u1", "Angular motion", [
    lesson("v4-angular", "Angular velocity", "pa-angular", [
      card("How fast it turns", [
        "Angular velocity ω is how fast something turns, in radians per second. A full turn is 2π radians.",
        "For something moving at speed v on a circle of radius r, ω = v ÷ r."],
        formula="ω = v ÷ r    T = 2πr ÷ v", example="40 m/s on a 160 m circle: ω = 0.25 rad/s, T = 2π × 160 ÷ 40 ≈ 25 s"),
      card("Period and frequency", [
        "The period T is the time for one lap; the frequency f = 1 ÷ T is laps per second.",
        "Wheels have angular velocity too: a 0.3 m wheel at 30 m/s spins at ω = 100 rad/s."],
        fact="F1 engines spin at about 1,250 turns a second."),
    ], timed(1005, 30, "One lap in exactly 30 s", "One lap of the Skid Circle is 2π × 160 ≈ 1,005 m. Choose the speed that makes the period exactly 30 s, then tilt to stay on the circle.", rng=(20, 60), circle=True), [
      N("A car drives at {v} m/s on a circle of radius {r} m. What is its angular velocity?", "v/r", "ω = {v} ÷ {r} = {v/r} rad/s.", "ω = v ÷ r",
        dict(v=40, r=160), dict(v=(10, 50, 10), r=(20, 200, 20)), unit="rad/s", where="abs(100*v/r - round(100*v/r)) < 0.000001"),
      N("A lap takes {T} s. What is the frequency in laps per second?", "1/T", "f = 1 ÷ {T} = {1/T} laps/s.", "f = 1 ÷ T", dict(T=25), dict(T=(2, 50, 2)), where="abs(100/T - round(100/T)) < 0.000001"),
      N("A lap of {L} m takes {T} s. What speed is that?", "L/T", "v = {L} ÷ {T} = {L/T} m/s.", "v = distance ÷ time", dict(L=1005, T=30), dict(L=(600, 1200, 60), T=(10, 30, 5)), unit="m/s"),
      T("A full turn is 2π radians.", True, "360° = 2π radians.", "Radians measure angle using the radius.",
        alts=[("ω = v × r.", False, "It's ω = v ÷ r."), ("A shorter period means a faster spin.", True, "Less time per turn.")]),
    ], importance=3),
    lesson("v4-gforce", "g-forces", "pa-gforce", [
      card("Measuring acceleration in g", [
        "Pilots and drivers measure acceleration in multiples of Earth's gravity, g ≈ 10 m/s². 2 g means 20 m/s².",
        "In a corner the g-force is v² ÷ r divided by g."],
        formula="g-force = a ÷ 10", example="30 m/s round a 45 m radius: a = 20 m/s², so 2 g"),
      card("What it feels like", [
        "At 1 g sideways you feel pushed into the side of your seat as hard as gravity pulls you down.",
        "F1 drivers feel up to 5 g in fast corners and under braking; their neck muscles are huge."],
        fact="Fighter pilots wear special suits to cope with 9 g."),
    ], circle("Feel the g", "Cruise control holds 40 m/s round the Skid Circle. The game measures the acceleration towards the centre: divide by 10 for the g-force."), [
      N("An acceleration of {a} m/s² is how many g? (g = 10)", "a/10", "{a} ÷ 10 = {a/10} g.", "g-force = a ÷ 10", dict(a=20), dict(a=(5, 60, 5))),
      N("{v} m/s round a {r} m radius: what is the cornering g-force? (g = 10)", "v^2/r/10", "a = {v}² ÷ {r} = {v^2/r} m/s², which is {v^2/r/10} g.", "a = v² ÷ r, then ÷ 10",
        dict(v=30, r=45), dict(v=(10, 40, 10), r=(20, 200, 20)), where="abs(1000*v^2/r - round(1000*v^2/r)) < 0.000001"),
      C("A driver feels 3 g in a corner. Their sideways acceleration is about…", ["30 m/s²", "3 m/s²", "13 m/s²", "300 m/s²"], 0, "3 × 10 = 30 m/s².", "Multiply by g.",
        alts=[("5 g is about…", ["50 m/s²", "5 m/s²", "15 m/s²", "500 m/s²"], 0, "5 × 10 = 50 m/s².")]),
      T("Taking the same corner twice as fast quadruples the g-force.", True, "a = v² ÷ r.", "Speed is squared.",
        alts=[("A tighter corner at the same speed gives a smaller g-force.", False, "Smaller r, bigger v² ÷ r."), ("Standing still on Earth you feel 1 g.", True, "Gravity itself.")]),
    ], predict=est("v4-gforce-predict", "At 40 m/s on the 160 m circle, guess the acceleration towards the centre the game will measure.", "centripetal", "m/s²", "a = v² ÷ r: see what the game measures.")),
    race("v4-race-neon", "Race: Neon Helix", "neon-helix-2", "The tower helix, neon hops and the corkscrew. Count the g in every spiral."),
  ]),
  ("v4u2", "Banking and limits", [
    lesson("v4-banking", "Banked curves", "pa-banking", [
      card("Tilt the road", [
        "On a flat corner, only friction pushes the car inwards. Tilt (bank) the road and the road's push points partly inwards too.",
        "That lets cars take banked corners faster, and even helps on slippery days."],
        formula="needed inward acceleration = v² ÷ r", example="Velodromes bank up to 45° so bikes can lean through the turns"),
      card("Too fast, too slow", [
        "Each banked curve has an ideal speed where no friction is needed at all. Faster, and friction must help pull you in; slower, and you'd slide down.",
        "The Neon Helix and Orbit Station spirals are banked for this reason."],
        fact="Daytona's banking is 31°: steep enough that it's hard to walk up."),
    ], grip("Grip on a flat curve", "The Skid Circle is flat, so only the tyres pull the car in. At 40 then 80 m/s, watch how much it slides when the grip is stretched."), [
      N("At {v} m/s round a {r} m radius banked curve, what inward acceleration is needed?", "v^2/r", "{v}² ÷ {r} = {v^2/r} m/s².", "a = v² ÷ r",
        dict(v=30, r=90), dict(v=(10, 50, 10), r=(20, 200, 20)), unit="m/s²", where="abs(100*v^2/r - round(100*v^2/r)) < 0.000001"),
      N("A {m} kg car takes that {v} m/s, {r} m curve. What inward force is needed?", "m*v^2/r", "F = {m} × {v^2} ÷ {r} = {m*v^2/r} N.", "F = mv² ÷ r",
        dict(m=800, v=30, r=90), dict(m=(500, 1000, 100), v=(10, 40, 10), r=(50, 200, 50)), unit="N"),
      C("Why are fast corners on race tracks banked?", ["So the road helps push the car inwards", "To make them shorter", "To slow cars down", "To drain rainwater only"], 0,
        "Part of the road's push points into the turn.", "Where does the inward force come from?",
        alts=[("On a flat corner, what pushes the car inwards?", ["Friction from the tyres", "The engine", "Gravity", "Air"], 0, "Only sideways tyre friction.")]),
      T("A banked curve can be taken faster than a flat one with the same grip.", True, "The bank adds inward push.", "Banking helps the tyres.",
        alts=[("Banking makes no difference to cornering speed.", False, "It lets the road's push help turn the car."),
              ("Going slower than the ideal speed on a steep bank, a car could slide down it.", True, "Too little speed for the angle.")]),
    ], predict=est("v4-banking-predict", "The speed doubles from 40 to 80 m/s on the flat circle. Guess how many times more the car slides.", "slideRatio", "times", "The force needed grows with v².")),
    lesson("v4-limit", "Fastest safe corner", "pa-max-corner", [
      card("The grip limit", [
        "Tyres can give at most some sideways acceleration a_max. Since a = v² ÷ r, the fastest safe speed is v = √(a_max × r).",
        "With μ for grip, a_max = μg, so v_max = √(μgr)."],
        formula="v_max = √(a_max × r) = √(μ g r)", example="a_max = 16 m/s², r = 160 m: v = √2,560 ≈ 50.6 m/s"),
      card("Bigger radius, faster corner", [
        "Double the radius and you can corner √2 ≈ 1.4 times faster.",
        "That's why racing lines swing wide: a bigger radius allows a higher speed."],
        fact="The racing line uses the whole width of the track to make each corner's radius as big as possible."),
    ], timed(1005, 20.1, "Right at the limit", "The tyres hold up to about 16 m/s² on the 160 m Skid Circle, so v_max ≈ √(16 × 160) ≈ 50 m/s. Drive one 1,005 m lap at 50 m/s: it should take exactly 20.1 s.", rng=(20, 60), circle=True), [
      N("Tyres allow {a} m/s² sideways on a {r} m radius. What is the fastest safe speed?", "sqrt(a*r)", "v = √({a} × {r}) = √{a*r} = {sqrt(a*r)} m/s.", "v = √(a_max × r)",
        dict(a=10, r=90), dict(a=(5, 20, 5), r=(20, 320, 20)), unit="m/s", where="abs(sqrt(a*r) - round(sqrt(a*r))) < 0.000001"),
      N("With μ = {m} and g = 10, on a {v^2/(10*m)} m radius, what is v_max?", "v", "v = √({m} × 10 × {v^2/(10*m)}) = √{v^2} = {v} m/s.", "v_max = √(μgr)",
        dict(m=1, v=20), dict(m=(0.5, 1, 0.5), v=(10, 40, 2)), unit="m/s", where="abs(v^2/(10*m) - round(v^2/(10*m))) < 0.000001"),
      C("Making a corner's radius 4 times bigger lets you go…", ["2 times faster", "4 times faster", "16 times faster", "the same speed"], 0, "v ∝ √r: √4 = 2.", "v_max = √(a r)",
        alts=[("A wet road halves the grip. v_max becomes about…", ["0.7 times as fast", "half as fast", "a quarter as fast", "unchanged"], 0, "√0.5 ≈ 0.71.")]),
      T("Racing lines swing wide to make corners' radii bigger.", True, "A bigger radius allows a higher speed for the same grip.", "v_max grows with r.",
        alts=[("Better grip lets you corner faster.", True, "Bigger a_max, bigger v_max."), ("Corner speed doesn't depend on the radius.", False, "v_max = √(a r).")]),
    ]),
    race("v4-race-cascade", "Race: Cascade Caverns", "cascade-caverns-2", "Island hops, the cliff tunnel and the cascade glide. Find the limit in every turn."),
  ]),
])

W5 = world("pa-gravity-well", S, "Gravity Well", "Gravitation and orbits", "#a29bfe", [
  ("v5u1", "Universal gravitation", [
    lesson("v5-gravitation", "Newton's law of gravitation", "pa-gravitation", [
      card("Everything pulls everything", [
        "Every mass attracts every other mass. The force grows with both masses and shrinks with the square of the distance between them.",
        "G is a tiny constant, so you only notice gravity when one mass is huge, like a planet."],
        formula="F = G × m₁ × m₂ ÷ r²", example="Double the distance: the force is ¼ as strong"),
      card("The inverse-square law", [
        "Triple the distance and the force is 1/9. Halve it and the force is 4 times stronger.",
        "The same law explains falling apples, the Moon's orbit and the tides."],
        fact="Newton realised the force pulling an apple down also keeps the Moon in orbit."),
    ], mesa("Gravity's pull", "Cruise control holds 70 m/s over the mesas. Planet Apex's gravity pulls the car back down: measure how long it stays up."), [
      N("The distance between two masses becomes {k} times bigger. The force becomes 1/n as strong. What is n?", "k^2", "Inverse square: {k}² = {k^2}, so 1/{k^2}.", "F ∝ 1 ÷ r²",
        dict(k=3), dict(k=(2, 10, 1))),
      N("Two masses attract with {f} N. One mass doubles. What is the new force?", "2*f", "F ∝ m₁: double one mass, double the force: {2*f} N.", "F = Gm₁m₂ ÷ r²",
        dict(f=12), dict(f=(2, 50, 2)), unit="N"),
      N("Two masses attract with {f} N. The distance halves. What is the new force?", "4*f", "Half the distance: 2² = 4 times the force: {4*f} N.", "F ∝ 1 ÷ r²",
        dict(f=10), dict(f=(2, 50, 2)), unit="N"),
      T("Gravity acts between all masses, even two apples.", True, "It's just extremely weak for small masses.", "Newton's law has no exceptions.",
        alts=[("Doubling the distance halves the gravitational force.", False, "It's ¼: inverse square."),
              ("The Moon's orbit and a falling apple obey the same law.", True, "Newton's big idea.")]),
    ], predict=est("v5-gravitation-predict", "Planet Apex's gravity is strong. Guess how many seconds the car stays in the air on the first jump.", "airtime", "s", "Strong pull, short flight."), importance=3),
    lesson("v5-planets", "Gravity on other worlds", "pa-g-planets", [
      card("Why g differs", [
        "g at a planet's surface depends on its mass and radius: g = GM ÷ R². More mass, more g; bigger radius, less g.",
        "Earth's g is 9.8 m/s², the Moon's 1.6, Mars's 3.7 and Planet Apex's 24."],
        formula="g = G × M ÷ R²", example="A planet with Earth's radius but twice its mass has g ≈ 19.6 m/s²"),
      card("Same mass, different weight", [
        "Your mass is the same on every world; your weight W = mg changes.",
        "Jumps and gaps change too: on a low-g world you could clear Planet Apex's mesa gap at a crawl."],
        fact="On the Moon, a car leaving a 40 m gap at 25 m/s would fly 3.5 times further than on Earth before landing."),
    ], gap("Clear the gap in Apex gravity", "Pick a speed between 50 and 80 m/s and find the slowest that clears the 40 m gap in Planet Apex's strong gravity."), [
      N("A {m} kg rover weighs how much on Mars (g = 3.7)?", "m*3.7", "W = {m} × 3.7 = {m*3.7} N.", "W = m × g", dict(m=100), dict(m=(10, 200, 10)), unit="N"),
      N("A planet has the same radius as Earth but {k} times the mass. Its g is how many times Earth's?", "k", "g ∝ M: {k} times the mass gives {k} times the g.", "g = GM ÷ R²",
        dict(k=2), dict(k=(2, 8, 1))),
      N("A planet has Earth's mass but {k} times the radius. Its g is 1/n of Earth's. What is n?", "k^2", "g ∝ 1 ÷ R²: {k}² = {k^2}.", "g = GM ÷ R²", dict(k=2), dict(k=(2, 6, 1))),
      T("An astronaut's mass is smaller on the Moon.", False, "Mass is the same; weight is smaller.", "Mass vs weight.",
        alts=[("A bigger planet always has a bigger g.", False, "It depends on mass and radius: a big, light planet can have a small g."),
              ("Planet Apex's g is about 2.4 times Earth's.", True, "24 ÷ 9.8 ≈ 2.4.")]),
    ]),
    race("v5-race-orbit", "Race: Orbit Station", "orbit-station", "The habitat-ring spiral, the module jump and the zero-g glide. Gravity is optional here."),
  ]),
  ("v5u2", "Orbits", [
    lesson("v5-orbits", "Orbits", "pa-orbits", [
      card("Falling around", [
        "An orbit is falling sideways fast enough that the ground curves away beneath you. Gravity provides the centripetal force.",
        "For a circular orbit: v = 2πr ÷ T, and gravity's pull equals mv² ÷ r."],
        formula="v = 2πr ÷ T    GMm ÷ r² = mv² ÷ r", example="The ISS orbits at about 7,700 m/s, taking 92 minutes per lap"),
      card("Higher means slower", [
        "Further from the planet, gravity is weaker, so orbits are slower and take longer.",
        "Geostationary satellites orbit once a day, so they stay above the same spot."],
        fact="Your laps of the Skid Circle are a tiny model: speed and radius set the lap time."),
    ], timed(1005, 33.5, "A model orbit", "Model an orbit on the Skid Circle: one 1,005 m lap must take exactly 33.5 s. Choose the orbital speed v = 2πr ÷ T, then tilt to stay on it.", rng=(20, 60), circle=True), [
      N("A satellite orbits a circle of circumference {c} km in {t} s. What is its speed in km/s?", "c/t", "v = {c} ÷ {t} = {c/t} km/s.", "v = distance ÷ time",
        dict(c=42000, t=6000), dict(c=(30000, 48000, 3000), t=(3000, 6000, 1000)), unit="km/s", where="abs(100*c/t - round(100*c/t)) < 0.000001"),
      N("At {v} m/s on a {r} m radius, what centripetal acceleration does gravity provide?", "v^2/r", "{v}² ÷ {r} = {v^2/r} m/s².", "a = v² ÷ r",
        dict(v=40, r=160), dict(v=(10, 50, 10), r=(20, 200, 20)), unit="m/s²", where="abs(100*v^2/r - round(100*v^2/r)) < 0.000001"),
      C("A satellite moves to a higher orbit. Its orbital speed…", ["decreases", "increases", "stays the same", "becomes zero"], 0, "Weaker gravity higher up means a slower orbit.",
        "Further out, gravity is weaker.", alts=[("Which takes longest to orbit the Earth?", ["A geostationary satellite", "The ISS", "A low spy satellite", "A satellite just above the air"], 0, "It's the highest: one lap a day.")]),
      T("An orbiting astronaut is still pulled by gravity.", True, "Gravity is what keeps them in orbit; they're falling around the planet.", "What provides the centripetal force?",
        alts=[("There is no gravity on the ISS.", False, "Gravity there is about 90% of Earth's; they float because they're falling."),
              ("Geostationary satellites orbit once a day.", True, "So they stay over one spot.")]),
    ]),
    lesson("v5-escape", "Escape velocity", "pa-escape", [
      card("Leaving for good", [
        "Throw something fast enough and it never comes back: that's escape velocity. Its kinetic energy beats the energy needed to climb out of gravity's well.",
        "For a planet of radius R, v_escape = √(2gR)."],
        formula="v_escape = √(2 × g × R)", example="Earth: √(2 × 9.8 × 6,400,000) ≈ 11,200 m/s"),
      card("Small worlds, easy escapes", [
        "The Moon's escape velocity is only about 2,400 m/s. On a tiny asteroid you could jump off into space.",
        "Rockets don't need escape velocity to reach orbit, only about 7,800 m/s."],
        fact="Your car's top speed is less than 1% of Earth's escape velocity."),
    ], launch(70, "Racing towards escape", "The car launches from rest to 70 m/s. Real escape velocity is about 160 times faster!"), [
      N("v_escape = √(2gR). With g = {g} and R = {R} m, what is v_escape?", "sqrt(2*g*R)", "√(2 × {g} × {R}) = √{2*g*R} = {sqrt(2*g*R)} m/s.", "v = √(2gR)",
        dict(g=2, R=1600), dict(g=(1, 8, 1), R=(200, 5000, 200)), unit="m/s", where="abs(sqrt(2*g*R) - round(sqrt(2*g*R))) < 0.000001"),
      N("Earth's escape velocity is 11,200 m/s. How many times faster is that than a {v} m/s car?", "11200/v", "11,200 ÷ {v} = {11200/v}.", "Divide one speed by the other.",
        dict(v=70), dict(v=(10, 100, 10)), where="abs(100*11200/v - round(100*11200/v)) < 0.000001"),
      C("Which body has the smallest escape velocity?", ["A small asteroid", "The Moon", "Earth", "Jupiter"], 0, "Least gravity, easiest escape.", "Smaller, lighter worlds are easier to leave.",
        alts=[("Which has the biggest escape velocity?", ["Jupiter", "Earth", "The Moon", "Mars"], 0, "Jupiter's huge mass makes escape hardest.")]),
      T("To reach orbit, a rocket needs the full escape velocity.", False, "Orbit needs about 7,800 m/s; escape needs 11,200.", "Orbit is falling around; escape is leaving.",
        alts=[("Escape velocity doesn't depend on the mass of the thing escaping.", True, "Mass cancels: v = √(2gR)."),
              ("On a tiny asteroid you could jump off into space.", True, "Its escape velocity can be just a few m/s.")]),
    ], predict=est("v5-escape-predict", "Guess how many seconds the car takes to reach 70 m/s from rest.", "time", "s", "A long way short of escape velocity!")),
    race("v5-race-starfall", "Race: Starfall Ridge", "starfall-ridge-2", "Switchbacks, the observatory loop and the valley glide. Look up: those stars are orbiting too."),
  ]),
])

WORLDS = [W2, W3, W4, W5]
