from kit import *

S = "physics-fundamentals"
CONCEPTS = [
    ("forces-basics", "Pushes and pulls", "Forces are pushes and pulls measured in newtons; they can start, stop, speed up, slow down or turn things."),
    ("balanced-forces", "Balanced forces", "Balanced forces keep things still or at a steady speed; unbalanced forces change motion."),
    ("air-resistance", "Air resistance", "Drag grows with speed and limits top speed; streamlined shapes cut through air."),
    ("mass-weight", "Mass and weight", "Mass is how much stuff; weight is gravity's pull: weight = mass × g."),
    ("energy-stores", "Energy stores", "Energy is stored as movement, height, heat and more, and moves between stores."),
    ("energy-conservation", "Energy is never used up", "Energy changes store but the total stays the same; some always ends up as heat."),
    ("averages", "Averages", "Mean, median and range of measurements like lap times."),
    ("measurement", "Measuring well", "Choosing units, measuring carefully, and repeating to get reliable results."),
]

W3 = world("pf-force-field", S, "Force Field", "Pushes, pulls and drag", "#ff9f43", [
  ("f3u1", "Pushes and pulls", [
    lesson("f3-forces", "Forces are pushes and pulls", "forces-basics", [
      card("What forces do", [
        "A force is a push or a pull. Forces can make things start moving, stop, speed up, slow down or change direction.",
        "We measure forces in newtons (N). Holding an apple takes about 1 N."],
        formula="force is measured in newtons (N)", example="The engine pushes the car forwards: a force."),
      card("Contact and non-contact", [
        "Some forces need touching, like a tyre pushing on the road or a hand pushing a door.",
        "Others work from a distance, like gravity pulling the car back down after a jump, or a magnet pulling a paper clip."],
        fact="On Planet Apex gravity pulls much harder than on Earth, so jumps come down fast."),
    ], launch(40, "Feel the push", "The engine pushes the car from a standstill to 40 m/s by itself. That push is a force."), [
      C("Which of these is a pull?", ["Gravity bringing the car down", "The engine pushing the car forward", "Your foot kicking a ball", "Pushing a trolley"], 0,
        "Gravity pulls things towards the ground.", "A pull brings something towards the thing pulling.",
        alts=[("Which of these is a push?", ["Kicking a football", "A magnet attracting a pin", "Gravity on a falling apple", "Reeling in a fish"], 0, "Kicking pushes the ball away from your foot.")]),
      C("What unit do we measure force in?", ["newtons", "metres", "seconds", "kilograms"], 0, "Forces are measured in newtons (N).", "It's named after Isaac Newton.",
        alts=[("A force of 5 N means 5…", ["newtons", "metres", "minutes", "kilograms"], 0, "N stands for newtons.")]),
      T("Gravity is a non-contact force.", True, "It pulls even when nothing is touching, like a ball falling through the air.", "Does gravity need things to touch?",
        alts=[("Friction from a tyre on the road is a non-contact force.", False, "The tyre has to touch the road: a contact force."),
              ("A magnet can pull a paper clip without touching it.", True, "Magnetism is a non-contact force.")]),
      N("Two people push a box the same way with {a} N and {b} N. What is the total push?", "a+b", "Forces the same way add up: {a} + {b} = {a+b} N.", "Pushes in the same direction add together.",
        dict(a=30, b=20), dict(a=(10, 60, 5), b=(10, 60, 5)), unit="N"),
    ], predict=est("f3-forces-predict", "Guess how many seconds the engine's push takes to get the car from 0 to 40 m/s.", "time", "s", "Watch the clock as the force speeds you up."), importance=3),
    lesson("f3-balanced", "Balanced and unbalanced", "balanced-forces", [
      card("Balanced forces", [
        "When the forces on something are equal and opposite, they're balanced. It either stays still or keeps moving at a steady speed.",
        "A car cruising at a steady speed has the engine's push balancing the drag and friction holding it back."],
        example="Tug of war with both teams pulling 300 N: nobody moves."),
      card("Unbalanced forces", [
        "If one force is bigger, the forces are unbalanced and the motion changes: speeding up, slowing down or turning.",
        "The overall force is the difference between them, in the direction of the bigger one."],
        formula="overall force = bigger force − smaller force"),
    ], timed(900, 30, "Balanced cruising", "At a steady speed the forces are balanced. Choose the speed that covers 900 m in exactly 30 s, and the car will hold it."), [
      N("A car is pushed forwards with {f} N while drag pulls back with {d} N. What is the overall force?", "f-d", "{f} − {d} = {f-d} N forwards.", "Take the smaller force away from the bigger one.",
        dict(f=500, d=300), dict(f=(300, 900, 50), d=(100, 250, 50)), unit="N"),
      C("A car cruises at a steady 30 m/s on a straight road. The forces on it are…", ["balanced", "unbalanced forwards", "unbalanced backwards", "zero because nothing pushes"], 0,
        "Steady speed in a straight line means the forces balance.", "Is the speed changing?",
        alts=[("A car is speeding up. The forces on it are…", ["unbalanced", "balanced", "zero", "only gravity"], 0, "Speeding up needs an unbalanced force.")]),
      N("Team A pulls with {a} N and team B with {b} N. By how much does the winning team out-pull the other?", "abs(a-b)", "The difference is {abs(a-b)} N.", "Overall force = bigger − smaller.",
        dict(a=350, b=300), dict(a=(200, 500, 10), b=(200, 500, 10)), unit="N", where="a != b"),
      T("If the forces on a moving car are balanced, it stops.", False, "Balanced forces keep it moving at a steady speed.", "Balanced forces mean no change in motion.",
        alts=[("A parked car has balanced forces on it.", True, "It stays still: the forces balance."),
              ("You need an unbalanced force to change direction.", True, "Turning is a change of motion.")]),
    ]),
    race("f3-race-gus", "Race: Gus Loop", "gus-loop", "A face-shaped loop through a giant junk-food feast. Balance your speed in the corners."),
  ]),
  ("f3u2", "Friction and air", [
    lesson("f3-drag", "Air resistance", "air-resistance", [
      card("Pushing through air", [
        "Moving through air means pushing air out of the way. The air pushes back: that's air resistance, or drag.",
        "The faster you go, the bigger the drag. Eventually it balances the engine's push and the car can't go any faster."],
        example="A parachute has huge drag, so you fall slowly."),
      card("Streamlined shapes", [
        "Smooth, pointed shapes cut through air with less drag. That's why race cars, planes and fast fish are streamlined.",
        "A bike rider tucks down low to have less drag."],
        fact="Your car's top speed on the Drag Strip is where the engine's push and the drag balance."),
    ], sprint("Find the top speed", "The car speeds up down the 1,700 m Drag Strip until drag balances the engine. Watch your speed level off."), [
      C("Which shape has the least air resistance?", ["A pointed, smooth race car", "A flat sheet held face-on", "An open umbrella", "A parachute"], 0,
        "Streamlined shapes cut through the air.", "Smooth and pointed slips through air.",
        alts=[("Which has the most air resistance?", ["An open parachute", "A dart", "A race car", "A falcon diving"], 0, "A parachute is built to catch lots of air.")]),
      T("Air resistance gets bigger the faster you go.", True, "More speed means pushing more air each second, so more drag.", "Think of sticking your hand out of a car window.",
        alts=[("Air resistance is the same at every speed.", False, "It grows as you go faster."), ("Drag can stop a car speeding up any more.", True, "When drag balances the push, speed stops rising.")]),
      N("At top speed the engine pushes with {f} N. How big is the drag?", "f", "At top speed the forces balance, so drag = {f} N.", "At top speed the forces are balanced.",
        dict(f=4000), dict(f=(1000, 9000, 500)), unit="N"),
      C("Why does a cyclist crouch low?", ["To have less air resistance", "To be heavier", "To go uphill", "To make more friction"], 0,
        "A smaller, smoother shape has less drag.", "Think about shape and air.",
        alts=[("Why are race cars low and smooth?", ["Less air resistance", "To look heavy", "More drag", "To slow down"], 0, "Streamlined shapes have less drag.")]),
    ], predict=est("f3-drag-predict", "Guess the car's top speed on the Drag Strip, when drag balances the engine.", "topSpeed", "m/s", "Watch where the speed stops rising.")),
    lesson("f3-weight", "Mass and weight", "mass-weight", [
      card("Not the same thing", [
        "Mass is how much stuff something is made of, in kilograms. It's the same everywhere.",
        "Weight is how hard gravity pulls on that mass, in newtons. It changes from planet to planet."],
        formula="weight = mass × g", example="On Earth (g ≈ 10): 50 kg weighs 50 × 10 = 500 N"),
      card("Different planets", [
        "On the Moon g is about 1.6, so you'd weigh much less. On Planet Apex g is 24, so everything weighs 2.4 times more than on Earth.",
        "Your mass doesn't change when you travel: only your weight does."],
        fact="An astronaut with 80 kg of mass weighs about 800 N on Earth but only about 130 N on the Moon."),
    ], mesa("Heavy gravity", "Cruise control holds 70 m/s across the mesa gaps. Planet Apex's strong gravity pulls the car down quickly: watch the airtime."), [
      N("Using g = 10, how much does a {m} kg object weigh on Earth?", "m*10", "weight = {m} × 10 = {m*10} N.", "weight = mass × g", dict(m=50), dict(m=(5, 90, 5)), unit="N"),
      N("On Planet Apex (g = 24), how much does a {m} kg robot weigh?", "m*24", "weight = {m} × 24 = {m*24} N.", "weight = mass × g", dict(m=10), dict(m=(2, 30, 1)), unit="N"),
      C("An astronaut flies from Earth to the Moon. What changes?", ["Their weight", "Their mass", "Both", "Neither"], 0, "Mass stays the same; gravity is weaker, so weight drops.",
        "Which one depends on gravity?", alts=[("A rock is taken to Planet Apex. What stays the same?", ["Its mass", "Its weight", "Both change", "Neither"], 0, "Mass doesn't depend on gravity.")]),
      T("Weight is measured in kilograms.", False, "Weight is a force, so it's in newtons. Mass is in kilograms.", "Weight is a force.",
        alts=[("Mass is measured in kilograms.", True, "Mass is how much stuff, in kg."), ("You weigh more on Planet Apex than on Earth.", True, "Its g is 24, about 2.4 times Earth's.")]),
    ], predict=est("f3-weight-predict", "Planet Apex's gravity is strong. Guess how many seconds the car stays in the air on the first mesa jump.", "airtime", "s", "Strong gravity means short jumps.")),
    race("f3-race-lava", "Race: Lava Gorge", "lava-gorge-2", "Hall hairpins, the volcano spiral and the lava glide. Drag and gravity both want to slow you down."),
  ]),
])

W4 = world("pf-energy-island", S, "Energy Island", "Energy and measuring", "#2ecc71", [
  ("f4u1", "Energy", [
    lesson("f4-stores", "Energy stores", "energy-stores", [
      card("Where energy is kept", [
        "Energy is stored in different ways. Moving things have movement (kinetic) energy. High-up things have height (gravitational) energy.",
        "Fuel and batteries store chemical energy. Hot things store heat energy."],
        example="A car at the top of a hill has height energy; rolling down turns it into movement energy."),
      card("Energy moves between stores", [
        "When the glider dives, height energy turns into movement energy and it speeds up.",
        "When the brakes come on, movement energy turns into heat in the brakes."],
        fact="Energy is measured in joules (J)."),
    ], glide("Height into speed", "Cruise control takes you to the top of the pyramid. When the glider dives, height energy becomes movement energy."), [
      C("A car is parked at the top of a high hill. Which energy store is biggest?", ["Height (gravitational) energy", "Movement energy", "Sound energy", "Light energy"], 0,
        "It's high up and not moving.", "Is it moving, or high up?",
        alts=[("A car races along a flat road. Which store is biggest?", ["Movement (kinetic) energy", "Height energy", "Elastic energy", "Light energy"], 0, "It's moving fast.")]),
      C("The glider dives down. What happens to its energy?", ["Height energy turns into movement energy", "Movement energy turns into height", "It disappears", "Nothing changes"], 0,
        "Going down trades height for speed.", "Down means less height and more speed.",
        alts=[("A ball is thrown upwards. As it rises, what happens?", ["Movement energy turns into height energy", "Height turns into movement", "Energy vanishes", "Nothing"], 0, "It slows as it climbs.")]),
      T("Energy is measured in joules.", True, "J for joules, named after James Joule.", "It isn't newtons (that's force).",
        alts=[("Energy is measured in newtons.", False, "Newtons measure force; joules measure energy."),
              ("Batteries store chemical energy.", True, "Chemical energy is turned into electrical energy.")]),
      N("A ball has {h} J of height energy at the top of a ramp. Ignoring friction, how much movement energy does it have at the bottom?", "h",
        "All {h} J of height energy turns into movement energy.", "With no friction, energy just changes store.", dict(h=200), dict(h=(50, 900, 50)), unit="J"),
    ], predict=est("f4-stores-predict", "Guess how much speed the glider gains on the way down from the pyramid.", "speedGain", "m/s", "Height energy becomes movement energy.")),
    lesson("f4-conservation", "Energy is never used up", "energy-conservation", [
      card("The total stays the same", [
        "Energy is never made or destroyed. It just moves from one store to another. Scientists call this conservation of energy.",
        "If 100 J goes in, 100 J comes out, even if some of it isn't useful."],
        formula="energy in = useful energy out + wasted energy", example="100 J in, 70 J useful: 30 J wasted as heat"),
      card("Where the waste goes", [
        "Most wasted energy ends up as heat: in the brakes, the tyres or the air.",
        "Braking a fast car makes the brakes very hot: that's the movement energy turning into heat."],
        fact="Some electric cars put braking energy back into the battery instead of wasting it."),
    ], stopbox(20, 10, "Braking turns motion into heat", "The car cruises at 20 m/s and its brakes slow it at 10 m/s². Work out where to brake: v² ÷ (2a). All its movement energy becomes heat.", "f4-conservation-predict"), [
      N("A motor takes in {i} J. {u} J is useful movement. How much is wasted?", "i-u", "{i} − {u} = {i-u} J wasted (mostly as heat).", "energy in = useful + wasted",
        dict(i=100, u=70), dict(i=(100, 1000, 50), u=(40, 90, 10)), unit="J", where="i > u"),
      T("When a car brakes, its movement energy disappears.", False, "It turns into heat in the brakes and tyres.", "Energy is never destroyed.",
        alts=[("Energy can be made from nothing.", False, "Energy can only change store."), ("Braking makes the brakes hot.", True, "Movement energy becomes heat.")]),
      N("A ball has {a} J of height energy and {b} J of movement energy. How much energy does it have in total?", "a+b", "{a} + {b} = {a+b} J.", "Add up the stores.",
        dict(a=60, b=40), dict(a=(10, 90, 10), b=(10, 90, 10)), unit="J"),
      C("Where does most wasted energy in a car end up?", ["As heat", "As extra fuel", "As more speed", "It vanishes"], 0, "Friction and drag turn energy into heat.",
        "Feel the brakes after a hard stop.", alts=[("Where does a bouncing ball's energy go when it stops bouncing?", ["Heat and sound", "Nowhere: it vanishes", "Back into the hand", "Into more mass"], 0, "It spreads out as heat and sound.")]),
    ]),
    race("f4-race-prism", "Race: Prism Ribbon", "prism-ribbon-2", "Star hoops, crystal hops and the planet spiral. Trade height for speed on every drop."),
  ]),
  ("f4u2", "Measuring", [
    lesson("f4-averages", "Averages", "averages", [
      card("The mean", [
        "To find the mean, add up all the values and divide by how many there are.",
        "Lap times of 24, 26 and 25 s have a mean of (24 + 26 + 25) ÷ 3 = 25 s."],
        formula="mean = total ÷ number of values", example="(10 + 20 + 30) ÷ 3 = 20"),
      card("Median and range", [
        "The median is the middle value when they're in order. The range is the biggest minus the smallest.",
        "A small range means your results are consistent."],
        formula="range = biggest − smallest", fact="Racing teams look at the range of lap times to see how steady a driver is."),
    ], circle("Time a steady lap", "Cruise control holds 40 m/s round the Skid Circle. Tilt to stay on the circle. The game times your lap."), [
      N("Three lap times are {a} s, {b} s and {c} s. What is the mean?", "(a+b+c)/3", "({a} + {b} + {c}) ÷ 3 = {a+b+c} ÷ 3 = {(a+b+c)/3} s.", "Add them up and divide by 3.",
        dict(a=24, b=26, c=25), dict(a=(20, 30, 1), b=(20, 30, 1), c=(20, 30, 1)), unit="s"),
      N("Lap times: {a} s, {b} s, {c} s. What is the range?", "max(a, b, c)-min(a, b, c)", "{max(a, b, c)} − {min(a, b, c)} = {max(a, b, c)-min(a, b, c)} s.", "Biggest minus smallest.",
        dict(a=31, b=27, c=29), dict(a=(20, 35, 1), b=(20, 35, 1), c=(20, 35, 1)), unit="s"),
      N("Five times in order: {a}, {a+1}, {a+m}, {a+m+2}, {a+m+5}. What is the median?", "a+m", "The middle (third) value is {a+m}.", "Put them in order and pick the middle one.",
        dict(a=20, m=3), dict(a=(10, 40, 1), m=(2, 6, 1))),
      T("A small range means the results are close together.", True, "The biggest and smallest are near each other.", "Range = biggest − smallest.",
        alts=[("The mean is always the middle value.", False, "That's the median. The mean is total ÷ count."),
              ("Times of 25, 25 and 25 s have a range of 0.", True, "25 − 25 = 0.")]),
    ], predict=est("f4-averages-predict", "One lap of the Skid Circle at 40 m/s: guess how many seconds it takes.", "lapTime", "s", "The lap is about 1,005 m.")),
    lesson("f4-measuring", "Measuring well", "measurement", [
      card("Pick the right unit", [
        "Use units that fit: millimetres for a coin, metres for a track, kilometres for a road trip.",
        "Time short things in seconds and long things in minutes or hours."],
        example="1 km = 1,000 m, and 1 minute = 60 s"),
      card("Repeat and check", [
        "Every measurement has a little error. Measuring several times and taking the mean makes your answer more reliable.",
        "If one result is far from the others, check it: it might be a mistake."],
        fact="Race timing measures to a thousandth of a second, because races can be that close."),
    ], timed(500, 20, "Measure it exactly", "The gate is 500 m away. Choose the speed that gets there in exactly 20 s. The clock measures how close you get."), [
      N("How many metres are in {k} km?", "k*1000", "{k} × 1,000 = {k*1000} m.", "1 km = 1,000 m", dict(k=3), dict(k=(2, 9, 1)), unit="m"),
      N("How many seconds are in {m} minutes?", "m*60", "{m} × 60 = {m*60} s.", "1 minute = 60 seconds", dict(m=4), dict(m=(2, 10, 1)), unit="s"),
      C("Which unit is best for measuring the length of a race track?", ["metres", "millimetres", "grams", "seconds"], 0, "Tracks are hundreds or thousands of metres long.",
        "Choose a length unit that fits the size.", alts=[("Which unit is best for the width of a coin?", ["millimetres", "kilometres", "seconds", "newtons"], 0, "A coin is about 20 mm wide.")]),
      T("Measuring several times and taking the mean gives a more reliable result.", True, "Small errors cancel out.", "Repeats help.",
        alts=[("One measurement is always perfectly accurate.", False, "Every measurement has a little error."),
              ("A result far from the others might be a mistake.", True, "Check odd results.")]),
    ]),
    race("f4-race-midnight", "Race: Midnight Matinee", "midnight-matinee-2", "The aisle slalom, the seat hops and the balcony jump. Time every lap."),
  ]),
])

WORLDS = [W3, W4]
