from kit import *

S = "physics-intermediate"
MASS = "Arcade physics: the game doesn't use the car's mass, so these sums treat it as 800 kg."
CONCEPTS = [
    ("pi-kinetic", "Kinetic energy", "Kinetic energy = ½mv²: doubling speed gives four times the energy."),
    ("pi-potential", "Gravitational potential energy", "GPE = mgh: energy stored by height."),
    ("pi-energy-conservation", "Conservation of energy", "Energy changes form but the total is constant: mgh becomes ½mv², brakes turn ½mv² into heat."),
    ("pi-efficiency", "Efficiency", "Efficiency = useful energy out ÷ total energy in, as a percentage."),
    ("pi-momentum-conservation", "Conservation of momentum", "In a collision the total momentum before equals the total after."),
    ("pi-collisions", "Elastic and inelastic collisions", "Elastic collisions keep kinetic energy; inelastic ones lose some, often sticking together."),
    ("pi-crumple", "Crumple zones", "Making a stop take longer lowers the force: F = change in momentum ÷ time."),
    ("pi-reaction", "Reaction time", "Thinking distance = speed × reaction time; stopping distance = thinking + braking distance."),
    ("pi-moments", "Moments", "Turning effect = force × distance from the pivot; balanced moments make a lever balance."),
    ("pi-centre-mass", "Centre of mass", "The point where weight acts; low centres of mass keep cars stable in corners."),
    ("pi-gears", "Gears and wheels", "Distance per wheel turn = circumference; gear ratios trade speed for turning force."),
    ("pi-pressure", "Pressure", "Pressure = force ÷ area: tyres, brakes and grip."),
    ("pi-waves", "Waves", "Waves carry energy; frequency, period and wavelength."),
    ("pi-wave-speed", "Wave speed", "wave speed = frequency × wavelength; sound travels about 340 m/s in air."),
    ("pi-sound", "Sound and echoes", "Sound is a vibration; echoes time a round trip: distance = speed × time ÷ 2."),
    ("pi-doppler", "The Doppler effect", "A sound source moving towards you sounds higher; moving away, lower."),
]

W2 = world("pi-energy-works", S, "Energy Works", "Kinetic, potential and efficient", "#ff5e7e", [
  ("i2u1", "Kinetic and potential", [
    lesson("i2-kinetic", "Kinetic energy", "pi-kinetic", [
      card("Energy of motion", [
        "Anything moving has kinetic energy. It depends on mass and, even more, on speed.",
        "Speed is squared: double the speed and the kinetic energy is four times bigger."],
        formula="KE = ½ × m × v²", example="800 kg at 20 m/s: ½ × 800 × 400 = 160,000 J", label=MASS),
      card("Why speed matters so much", [
        "Going from 20 to 40 m/s doesn't double the energy, it quadruples it. That's why fast crashes are so much worse.",
        "All that energy has to go somewhere when you stop: into heat in the brakes."],
        fact="A car at 83 m/s has about 17 times the kinetic energy it has at 20 m/s."),
    ], launch(40, "Build up kinetic energy", "The car launches from rest to 40 m/s. Every metre per second adds more kinetic energy than the last."), [
      N("What is the kinetic energy of a {m} kg car at {v} m/s?", "0.5*m*v^2", "½ × {m} × {v}² = {0.5*m} × {v^2} = {0.5*m*v^2} J.", "KE = ½mv²",
        dict(m=800, v=20), dict(m=(500, 1200, 100), v=(10, 40, 10)), unit="J"),
      N("A car's speed goes from {v} to {v*k} m/s. How many times bigger is its kinetic energy?", "k^2", "Speed × {k} gives KE × {k}² = {k^2}.", "Square the speed factor.",
        dict(v=20, k=2), dict(v=(10, 30, 10), k=(2, 5, 1))),
      N("A {m} kg kart has {0.5*m*v^2} J of kinetic energy. What is its speed?", "v", "v² = 2 × {0.5*m*v^2} ÷ {m} = {v^2}, so v = {v} m/s.", "Rearrange: v = √(2KE ÷ m)",
        dict(m=200, v=10), dict(m=(100, 500, 100), v=(5, 30, 5)), unit="m/s"),
      T("Doubling a car's mass doubles its kinetic energy (same speed).", True, "KE = ½mv² is proportional to m.", "Look at where m appears in ½mv².",
        alts=[("Doubling a car's speed doubles its kinetic energy.", False, "It's four times: speed is squared."),
              ("A parked car has zero kinetic energy.", True, "v = 0, so ½mv² = 0.")]),
    ], predict=est("i2-kinetic-predict", "Guess how many seconds it takes to reach 40 m/s from rest.", "time", "s", "Kinetic energy builds up fast at the start."), importance=3),
    lesson("i2-potential", "Gravitational potential energy", "pi-potential", [
      card("Energy from height", [
        "Lifting something stores energy in it: gravitational potential energy. The higher and heavier, the more.",
        "Let it fall and that energy turns into kinetic energy."],
        formula="GPE = m × g × h", example="800 kg lifted 30 m on Planet Apex (g = 24): 800 × 24 × 30 = 576,000 J", label=MASS),
      card("Height to speed", [
        "Ignoring drag, all the GPE becomes KE at the bottom: mgh = ½mv². The mass cancels, so v = √(2gh).",
        "That means a heavy car and a light car reach the bottom of a drop at the same speed."],
        formula="v = √(2gh)", fact="The glider on the pyramid trades height for speed exactly like this."),
    ], glide("Spend your height", "Cruise control takes you up the pyramid. As the glider dives, its gravitational potential energy turns into kinetic energy."), [
      N("Using g = 10, what is the GPE of {m} kg lifted {h} m?", "m*10*h", "GPE = {m} × 10 × {h} = {m*10*h} J.", "GPE = mgh", dict(m=50, h=4), dict(m=(10, 90, 10), h=(2, 20, 1)), unit="J"),
      N("On Planet Apex (g = 24), what is the GPE of a {m} kg car {h} m up?", "m*24*h", "{m} × 24 × {h} = {m*24*h} J.", "GPE = mgh",
        dict(m=800, h=30), dict(m=(500, 1000, 100), h=(5, 40, 5)), unit="J"),
      N("Ignoring drag, how fast is something going after falling {h} m on Earth (g = 10)? v = √(2gh)", "sqrt(20*h)", "v = √(2 × 10 × {h}) = √{20*h} = {sqrt(20*h)} m/s.", "v = √(2gh)",
        dict(h=5), dict(h=(5, 125, 5)), unit="m/s", where="abs(sqrt(20*h) - round(sqrt(20*h))) < 0.000001"),
      T("A heavy car and a light car dropped from the same height (no air) land at the same speed.", True, "Mass cancels in mgh = ½mv².", "Look at v = √(2gh): is there an m?",
        alts=[("Lifting a box twice as high doubles its GPE.", True, "GPE = mgh is proportional to h."), ("GPE doesn't depend on mass.", False, "GPE = mgh: more mass, more GPE.")]),
    ], predict=est("i2-potential-predict", "Guess how much speed the glider gains as it dives down the pyramid.", "speedGain", "m/s", "Height becomes speed.")),
    race("i2-race-backyard", "Race: Backyard Grand Prix", "backyard-grand-prix", "The hose slalom, the pool jump and the trampoline spiral. Store energy on the climbs, spend it on the drops."),
  ]),
  ("i2u2", "Where energy goes", [
    lesson("i2-conservation", "Conservation of energy", "pi-energy-conservation", [
      card("Nothing is lost, only moved", [
        "Energy can't be created or destroyed. The total before always equals the total after.",
        "When you brake, kinetic energy becomes heat in the brakes. The work the brakes do equals the kinetic energy you had."],
        formula="work done by brakes = F × d = ½mv²", example="Braking force × stopping distance = kinetic energy"),
      card("Following the energy", [
        "On a roller coaster: GPE at the top → KE at the bottom → GPE as it climbs again, with a little lost to friction each time.",
        "Track the joules and you can predict speeds without knowing the time."],
        fact="That's why a coaster's first hill is always the tallest."),
    ], stopbox(30, 15, "Brakes do the work", "The car cruises at 30 m/s with 15 m/s² brakes. The brakes must turn all its kinetic energy into heat: choose the braking distance.", "i2-conservation-predict"), [
      N("A ball has {g} J of GPE at the top. Ignoring friction, how much KE does it have halfway down?", "g/2", "Half the height is lost, so half the GPE ({g/2} J) has become KE.",
        "Total energy stays the same.", dict(g=600), dict(g=(100, 1000, 100)), unit="J"),
      N("Brakes push with {f} N. The car had {f*d} J of kinetic energy. How far does it travel while stopping?", "d", "F × d = KE, so d = {f*d} ÷ {f} = {d} m.", "work done = force × distance",
        dict(f=8000, d=30), dict(f=(2000, 10000, 1000), d=(10, 50, 5)), unit="m"),
      C("On a roller coaster with no friction, where is the car fastest?", ["At the lowest point", "At the highest point", "Halfway up", "It's the same everywhere"], 0,
        "Lowest point: the most GPE has turned into KE.", "Less height means more speed.",
        alts=[("A swing has the most kinetic energy…", ["at the bottom of the swing", "at the highest point", "when it stops", "never"], 0, "All its GPE has become KE at the bottom.")]),
      T("Friction turns some kinetic energy into heat.", True, "That's where 'lost' energy goes.", "Rub your hands together.",
        alts=[("A coaster with friction can climb higher than where it started.", False, "It would need more energy than it had."),
              ("The total energy in a closed system stays the same.", True, "Conservation of energy.")]),
    ]),
    lesson("i2-efficiency", "Efficiency", "pi-efficiency", [
      card("Useful and wasted", [
        "No machine turns all its energy into the thing you want. Efficiency tells you what fraction is useful.",
        "A petrol engine is about 30% efficient: most of the fuel's energy becomes heat."],
        formula="efficiency = useful energy out ÷ total energy in × 100%", example="300 J useful out of 1,000 J: 30%"),
      card("Making things better", [
        "Less friction, streamlined shapes and good tyres all raise efficiency.",
        "Electric motors are around 90% efficient, which is one reason electric cars use less energy."],
        fact="Drag is the biggest waste at high speed: it's why top speed levels off."),
    ], sprint("Where does the power go?", "The car runs the 1,700 m Drag Strip. As drag grows, more of the engine's energy is wasted pushing air, and the speed levels off."), [
      N("A motor uses {i} J and gives {u} J of useful energy. What is its efficiency (%)?", "u/i*100", "{u} ÷ {i} × 100 = {u/i*100}%.", "efficiency = useful ÷ total × 100",
        dict(i=1000, u=300), dict(i=(200, 1000, 100), u=(50, 180, 10)), unit="%", where="u < i"),
      N("An engine is {e}% efficient and takes in {i} J. How much useful energy comes out?", "e/100*i", "{e}% of {i} = {e/100*i} J.", "useful = efficiency × total",
        dict(e=30, i=1000), dict(e=(10, 90, 10), i=(100, 2000, 100)), unit="J"),
      C("Which change makes a car more efficient?", ["A more streamlined shape", "Rougher tyres that drag", "Carrying heavy luggage", "Driving with the brakes on"], 0,
        "Less drag means less wasted energy.", "Less waste = more efficient.",
        alts=[("Which wastes the most energy at high speed?", ["Air resistance", "Paint colour", "Seat colour", "The radio"], 0, "Drag grows with speed.")]),
      T("A machine can be more than 100% efficient.", False, "It can't put out more energy than it takes in.", "Conservation of energy.",
        alts=[("An electric motor is usually more efficient than a petrol engine.", True, "About 90% versus about 30%."),
              ("Wasted energy usually ends up as heat.", True, "Friction and drag make heat.")]),
    ], predict=est("i2-efficiency-predict", "Guess the car's top speed, where drag wastes all the extra engine power.", "topSpeed", "m/s", "Watch the speed level off.")),
    race("i2-race-sky", "Race: Sky Bazaar", "sky-bazaar", "Rope bridges, island jumps and the minaret corkscrew. Waste as little energy as you can."),
  ]),
])

W3 = world("pi-collision-course", S, "Collision Course", "Momentum and safety", "#e74c3c", [
  ("i3u1", "Momentum is conserved", [
    lesson("i3-conservation", "Conservation of momentum", "pi-momentum-conservation", [
      card("Before equals after", [
        "When things collide or push apart, the total momentum before equals the total momentum after (if no outside force acts).",
        "Momentum is mass × velocity, and direction matters: one way is +, the other is −."],
        formula="m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂", example="A 1,000 kg car at 10 m/s hits a still 1,000 kg car and they stick: v = 10,000 ÷ 2,000 = 5 m/s"),
      card("Recoil", [
        "If two things push apart from rest, their momenta are equal and opposite. A cannon recoils when it fires.",
        "A boost ring gives your car momentum: something in the ring's machinery gets the opposite push."],
        fact="Rockets work by throwing gas backwards: the rocket gets the same momentum forwards."),
    ], rings("Momentum kick", "Glide off the pyramid and steer through a yellow ring. Watch your speed, and momentum, jump."), [
      N("A {m} kg car at {u} m/s hits a still {m} kg car and they stick together. How fast do they move?", "u/2", "Momentum {m*u} kg·m/s shared by {2*m} kg: {m*u} ÷ {2*m} = {u/2} m/s.",
        "Total momentum before = total after.", dict(m=1000, u=10), dict(m=(500, 1500, 100), u=(4, 30, 2)), unit="m/s"),
      N("A {m} kg trolley at {u} m/s joins a still {M} kg trolley. What is their speed together?", "m*u/(m+M)", "{m*u} ÷ {m+M} = {m*u/(m+M)} m/s.", "v = total momentum ÷ total mass",
        dict(m=2, u=6, M=1), dict(m=(1, 6, 1), u=(3, 12, 3), M=(1, 6, 1))),
      N("A {m} kg skater pushes off a {M} kg skater, moving away at {v} m/s. How fast does the {M} kg skater move?", "m*v/M", "Equal and opposite momentum: {m} × {v} = {m*v}, so {m*v} ÷ {M} = {m*v/M} m/s.",
        "Pushing apart from rest: momenta are equal and opposite.", dict(m=40, M=60, v=3), dict(m=(30, 60, 10), M=(40, 80, 10), v=(1, 6, 1)), unit="m/s"),
      T("When two cars collide, the total momentum is conserved.", True, "With no outside force, momentum before = momentum after.", "Before equals after.",
        alts=[("A cannon moves backwards when it fires.", True, "Recoil: equal and opposite momentum."),
              ("Momentum has no direction.", False, "Velocity has a direction, so momentum does too.")]),
    ], predict=est("i3-conservation-predict", "You'll reach the ring at about 70 m/s and it adds 50%. Guess your speed after it.", "ringOut", "m/s", "More speed, more momentum."), importance=3),
    lesson("i3-collisions", "Elastic and inelastic", "pi-collisions", [
      card("Bounce or stick", [
        "In an elastic collision, things bounce off and no kinetic energy is lost. Snooker balls are nearly elastic.",
        "In an inelastic collision, some kinetic energy becomes heat, sound and bent metal. When things stick together it's perfectly inelastic."],
        example="Two cars that crumple and stick: inelastic"),
      card("Momentum always, energy not always", [
        "Momentum is conserved in every collision. Kinetic energy is only conserved in elastic ones.",
        "Comparing kinetic energy before and after tells you how inelastic a collision was."],
        formula="KE lost = KE before − KE after", fact="Crash tests measure how much energy the car's structure soaks up."),
    ], timed(1000, 25, "Speed for the test", "A crash test needs the car to reach the 1,000 m barrier in exactly 25 s at a steady speed. Choose that speed."), [
      N("Two trolleys stick together. Before: {a} J of KE in total. After: {b} J. How much was lost?", "a-b", "{a} − {b} = {a-b} J became heat and sound.", "KE lost = before − after",
        dict(a=500, b=250), dict(a=(200, 1000, 50), b=(50, 150, 50)), unit="J", where="a > b"),
      C("Two balls bounce off with no kinetic energy lost. The collision is…", ["elastic", "inelastic", "perfectly inelastic", "impossible"], 0,
        "No KE lost = elastic.", "Elastic means bouncy, with no energy lost.",
        alts=[("Two cars crash and stick together. The collision is…", ["perfectly inelastic", "elastic", "super-elastic", "not a collision"], 0, "Sticking together loses the most KE.")]),
      T("Momentum is conserved even in inelastic collisions.", True, "Momentum is always conserved; kinetic energy isn't.", "Which one is always conserved?",
        alts=[("Kinetic energy is conserved in every collision.", False, "Only in elastic ones."), ("A clay ball hitting a wall and sticking is inelastic.", True, "It doesn't bounce: KE is lost.")]),
      N("A {m} kg ball at {v} m/s hits a still {m} kg ball and they stick. KE before is {0.5*m*v^2} J. What is the KE after?", "0.25*m*v^2",
        "They move at {v/2} m/s: ½ × {2*m} × {v/2}² = {0.25*m*v^2} J. Half was lost.", "Find the shared speed first, then ½mv² with the total mass.",
        dict(m=2, v=6), dict(m=(1, 6, 1), v=(2, 12, 2)), unit="J"),
    ]),
    race("i3-race-arcade", "Race: Arcade Overload", "arcade-overload", "The pinball jump, the joystick loop and pixel city. Pinballs are almost elastic: you are not."),
  ]),
  ("i3u2", "Safety", [
    lesson("i3-crumple", "Crumple zones", "pi-crumple", [
      card("Stop slowly, hurt less", [
        "The force in a crash depends on how quickly your momentum changes. Spread the stop over more time and the force drops.",
        "Crumple zones, airbags and seatbelts all make the stop take longer."],
        formula="force = change in momentum ÷ time", example="24,000 kg·m/s stopped in 0.1 s: 240,000 N; in 0.4 s: 60,000 N"),
      card("Longer stop, longer distance", [
        "Gentler braking takes more time and more distance, but the force is smaller.",
        "Engineers design cars to crumple at the front while keeping the passenger space strong."],
        fact="Racing barriers are soft for the same reason: they stretch the stop out."),
    ], stopbox(24, 8, "A gentle stop", "The car cruises at 24 m/s with gentle 8 m/s² brakes: a long, soft stop. Work out v² ÷ (2a) and set the brakes.", "i3-crumple-predict"), [
      N("A car's momentum of {p} kg·m/s is stopped in {t} s. What is the average force?", "p/t", "{p} ÷ {t} = {p/t} N.", "force = change in momentum ÷ time",
        dict(p=24000, t=0.4), dict(p=(10000, 30000, 2000), t=(0.1, 0.5, 0.1)), unit="N"),
      N("An airbag makes a stop take {k} times longer. How many times smaller is the force?", "k", "Same momentum change over {k} times the time: the force is {k} times smaller.", "F = Δp ÷ t",
        dict(k=4), dict(k=(2, 10, 1))),
      C("Why do cars have crumple zones?", ["To make the crash take longer so the force is smaller", "To make the car lighter", "To go faster", "To use less fuel"], 0,
        "More time to stop means less force on the people inside.", "Think F = Δp ÷ t.",
        alts=[("Why are gym mats soft?", ["They make the landing take longer, so the force is smaller", "They're cheaper", "They make you bounce higher", "They're warmer"], 0, "Longer stop, smaller force.")]),
      T("Stopping in half the time doubles the force.", True, "F = Δp ÷ t: half the time, twice the force.", "Look at where t is in F = Δp ÷ t.",
        alts=[("A seatbelt that stretches a little lowers the force on you.", True, "It makes your stop take longer."),
              ("A harder, faster stop is safer.", False, "It means a bigger force.")]),
    ]),
    lesson("i3-reaction", "Reaction time", "pi-reaction", [
      card("Thinking distance", [
        "Before you even press the brake, the car keeps going while you react. That's the thinking distance.",
        "A typical reaction time is about 0.7 s; tiredness and phones make it longer."],
        formula="thinking distance = speed × reaction time", example="At 30 m/s with 0.7 s: 30 × 0.7 = 21 m"),
      card("Stopping distance", [
        "Stopping distance = thinking distance + braking distance. Faster speeds make both bigger, and braking distance grows with speed squared.",
        "Speed limits near schools are low because stopping distances shrink so much."],
        formula="stopping distance = thinking + braking", fact="At 15 m/s (54 km/h) a car needs about 25 m to stop on a dry road."),
    ], cruise(15, "A school-zone speed", "Near a school the limit is 15 m/s. The cruise control only takes km/h: work out the setting so the car holds exactly 15 m/s."), [
      N("At {v} m/s with a reaction time of {r} s, what is the thinking distance?", "v*r", "{v} × {r} = {v*r} m.", "thinking distance = speed × reaction time",
        dict(v=30, r=0.7), dict(v=(10, 40, 5), r=(0.5, 1, 0.1)), unit="m"),
      N("Thinking distance {a} m, braking distance {b} m. What is the stopping distance?", "a+b", "{a} + {b} = {a+b} m.", "stopping = thinking + braking",
        dict(a=21, b=45), dict(a=(5, 30, 1), b=(10, 80, 5)), unit="m"),
      N("Convert {v} m/s to km/h.", "v*3.6", "{v} × 3.6 = {v*3.6} km/h.", "m/s × 3.6 = km/h", dict(v=15), dict(v=(5, 40, 5)), unit="km/h"),
      T("Using a phone while driving makes thinking distance longer.", True, "It slows your reaction, so the car travels further before braking.", "What happens to reaction time?",
        alts=[("Thinking distance happens after the brakes come on.", False, "It's the distance before you press the brake."),
              ("Doubling speed doubles the thinking distance.", True, "Thinking distance = speed × reaction time.")]),
    ]),
    race("i3-race-ocean", "Race: Ocean Floor Drive", "ocean-floor-drive", "The reef run, the shipwreck loop and the lighthouse climb. React early in the tight turns."),
  ]),
])

W4 = world("pi-turning-forces", S, "Turning Forces", "Moments, gears and pressure", "#9b59b6", [
  ("i4u1", "Moments and balance", [
    lesson("i4-moments", "Moments", "pi-moments", [
      card("The turning effect", [
        "A force can make something turn about a pivot. The turning effect is called a moment.",
        "The further from the pivot you push, the bigger the moment. That's why door handles are far from the hinges."],
        formula="moment = force × distance from pivot", example="20 N at 0.5 m: 20 × 0.5 = 10 N·m"),
      card("Balancing", [
        "A seesaw balances when the clockwise moments equal the anticlockwise moments.",
        "A heavy person close to the middle can balance a light person far out."],
        formula="clockwise moments = anticlockwise moments", fact="A spanner works by making your hand's force act far from the nut."),
    ], sprint("Torque to the wheels", "The engine's turning force (torque) drives the wheels down the 1,700 m strip."), [
      N("A {f} N force acts {d} m from a pivot. What is the moment?", "f*d", "{f} × {d} = {f*d} N·m.", "moment = force × distance",
        dict(f=20, d=0.5), dict(f=(10, 100, 10), d=(0.5, 3, 0.5)), unit="N·m"),
      N("On a seesaw, {a} N sits {x} m from the pivot. How far out must {b} N sit to balance?", "a*x/b", "{a} × {x} = {b} × d, so d = {a*x} ÷ {b} = {a*x/b} m.",
        "clockwise moments = anticlockwise moments", dict(a=600, x=1, b=300), dict(a=(300, 900, 100), x=(0.5, 2, 0.5), b=(200, 600, 100)), unit="m"),
      C("Where should you push a door to open it most easily?", ["Far from the hinges", "Right next to the hinges", "On the hinges", "It doesn't matter"], 0,
        "A bigger distance gives a bigger moment for the same force.", "moment = force × distance",
        alts=[("Why does a long spanner make a nut easier to turn?", ["Bigger distance gives a bigger moment", "It's heavier", "It's shinier", "It grips harder"], 0, "Same force, bigger distance, bigger moment.")]),
      T("Doubling the distance from the pivot doubles the moment (same force).", True, "moment = force × distance.", "Look at the formula.",
        alts=[("A heavy child must sit further from the pivot than a light child to balance.", False, "The heavy child sits closer."),
              ("Moments are measured in newton metres.", True, "N·m: force × distance.")]),
    ], predict=est("i4-moments-predict", "Guess how many seconds the 1,700 m sprint takes with the engine's full torque.", "time", "s", "The clock will tell.")),
    lesson("i4-com", "Centre of mass", "pi-centre-mass", [
      card("Where the weight acts", [
        "An object's weight acts as if it were all at one point: the centre of mass.",
        "For a ruler it's the middle. For a car it's low down, near the engine."],
        example="Balance a ruler on one finger: your finger is under the centre of mass"),
      card("Low and wide is stable", [
        "If the centre of mass goes outside the base, the object tips over. Low, wide things are hard to tip.",
        "Race cars are low and wide so they don't roll over in fast corners."],
        fact="Double-decker buses are tilt-tested to 28° to prove they won't tip."),
    ], circle("Stay planted", "Cruise control holds 40 m/s round the Skid Circle. A low centre of mass keeps the car flat; tilt to stay on the circle."), [
      C("Which is hardest to tip over?", ["A low, wide racing car", "A tall, thin bus", "A pencil standing on end", "A stack of books on one corner"], 0,
        "Low centre of mass and a wide base make it stable.", "Low and wide is stable.",
        alts=[("Which is easiest to tip over?", ["A tall, narrow vase", "A wide, flat dish", "A low racing car", "A brick lying flat"], 0, "High centre of mass, narrow base.")]),
      T("An object tips over when its centre of mass goes outside its base.", True, "Then its weight makes a turning moment that tips it.", "Where does the weight act?",
        alts=[("Putting heavy things high up makes a car more stable.", False, "It raises the centre of mass."),
              ("A ruler's centre of mass is in its middle.", True, "Its mass is spread evenly.")]),
      N("A uniform plank is {L} m long. How far from one end is its centre of mass?", "L/2", "Halfway: {L} ÷ 2 = {L/2} m.", "For an even object it's in the middle.",
        dict(L=4), dict(L=(2, 12, 1)), unit="m"),
      N("At {v} m/s on a circle of radius {r} m, what acceleration towards the centre is needed? (v² ÷ r)", "v^2/r", "{v}² ÷ {r} = {v^2} ÷ {r} = {v^2/r} m/s².", "a = v² ÷ r",
        dict(v=40, r=160), dict(v=(10, 40, 10), r=(40, 200, 40)), unit="m/s²"),
    ], predict=est("i4-com-predict", "At 40 m/s on the 160 m circle, guess the acceleration towards the centre the game will measure.", "centripetal", "m/s²", "40² ÷ 160: see what the game measures.")),
    race("i4-race-cascade", "Race: Cascade Caverns", "cascade-caverns-2", "Island hops, the cliff tunnel and the cascade glide. Keep the weight low through the turns."),
  ]),
  ("i4u2", "Gears and pressure", [
    lesson("i4-gears", "Gears and wheels", "pi-gears", [
      card("One turn, one circumference", [
        "Each time a wheel turns once, the car moves forward by the wheel's circumference.",
        "Circumference = π × diameter. A 0.6 m wheel moves about 1.88 m per turn."],
        formula="distance = turns × π × diameter", example="500 turns of a 0.6 m wheel: 500 × 3.14 × 0.6 ≈ 942 m"),
      card("Gear ratios", [
        "A small gear driving a big gear turns it slower but with more turning force. A big gear driving a small one makes it spin faster.",
        "Gear ratio = teeth on driven gear ÷ teeth on driving gear."],
        formula="gear ratio = driven teeth ÷ driver teeth", fact="Low gears help you pull away; high gears let you cruise fast."),
    ], timed(1200, 30, "Turn the wheels on time", "The wheels must carry the car 1,200 m in exactly 30 s at a steady speed. Choose that speed."), [
      N("A wheel has a circumference of {c} m. How far does the car go in {n} turns?", "c*n", "{n} × {c} = {c*n} m.", "distance = turns × circumference",
        dict(c=2, n=500), dict(c=(1, 3, 0.5), n=(100, 900, 100)), unit="m"),
      N("A driving gear has {a} teeth and the driven gear has {a*k}. What is the gear ratio?", "k", "{a*k} ÷ {a} = {k}.", "ratio = driven ÷ driver",
        dict(a=10, k=3), dict(a=(8, 20, 2), k=(2, 5, 1))),
      N("With a gear ratio of {k}, the motor turns {m} times. How many times does the wheel turn?", "m/k", "{m} ÷ {k} = {m/k} turns.", "The driven gear turns ratio times fewer times.",
        dict(k=3, m=300), dict(k=(2, 5, 1), m=(60, 600, 60)), where="m % k == 0"),
      T("A small gear driving a big gear makes the big gear turn faster.", False, "It turns slower, but with more turning force.", "Bigger gear, fewer turns.",
        alts=[("Low gears give more turning force for pulling away.", True, "They trade speed for force."),
              ("A wheel moves forward one circumference per turn.", True, "That's how far its rim rolls.")]),
    ]),
    lesson("i4-pressure", "Pressure", "pi-pressure", [
      card("Force spread over area", [
        "Pressure is how concentrated a force is. The same force on a smaller area makes a bigger pressure.",
        "That's why a sharp knife cuts and snowshoes stop you sinking."],
        formula="pressure = force ÷ area", example="1,000 N on 0.05 m²: 1,000 ÷ 0.05 = 20,000 Pa"),
      card("Tyres and grip", [
        "A tyre's contact patch spreads the car's weight over the road. Wider tyres spread it more.",
        "Brakes use pressure too: pushing fluid in small pipes makes big forces at the brake pads."],
        formula="1 pascal (Pa) = 1 N per m²", fact="Race tyres are wide to put more rubber on the road for grip."),
    ], grip("Grip under pressure", "The car rounds the Skid Circle at 40 m/s, then 80 m/s. The tyres' grip has to hold it on the curve: watch how much it slides."), [
      N("A force of {f} N acts on {a} m². What is the pressure in pascals?", "f/a", "{f} ÷ {a} = {f/a} Pa.", "pressure = force ÷ area",
        dict(f=1000, a=0.05), dict(f=(500, 5000, 500), a=(0.05, 0.5, 0.05)), unit="Pa"),
      N("A {w} N car rests on 4 tyres, each touching {a} m² of road. What is the pressure on the road?", "w/(4*a)", "Total area = 4 × {a} = {4*a} m². {w} ÷ {4*a} = {w/(4*a)} Pa.",
        "Add up the areas, then divide the force by the total.", dict(w=8000, a=0.02), dict(w=(4000, 12000, 1000), a=(0.01, 0.05, 0.01)), unit="Pa"),
      C("Why do snowshoes stop you sinking?", ["They spread your weight over a bigger area", "They make you lighter", "They melt the snow", "They push the snow up"], 0,
        "Bigger area means smaller pressure.", "pressure = force ÷ area",
        alts=[("Why does a sharp knife cut better?", ["Its tiny edge gives a huge pressure", "It's heavier", "It's colder", "It has more area"], 0, "Small area, big pressure.")]),
      T("Halving the area doubles the pressure (same force).", True, "pressure = force ÷ area.", "Look where area is in the formula.",
        alts=[("Wider tyres put a bigger pressure on the road.", False, "They spread the weight, so the pressure is smaller."),
              ("Pressure is measured in pascals.", True, "1 Pa = 1 N/m².")]),
    ], predict=est("i4-pressure-predict", "The speed doubles from 40 to 80 m/s. Guess how many times more the car slides sideways.", "slideRatio", "times", "Grip has to cope with speed squared.")),
    race("i4-race-starfall", "Race: Starfall Ridge", "starfall-ridge-2", "Switchbacks, the observatory loop and the valley glide. Trust the tyres."),
  ]),
])

W5 = world("pi-sound-track", S, "Sound Track", "Waves, sound and Doppler", "#3498db", [
  ("i5u1", "Waves", [
    lesson("i5-waves", "Waves", "pi-waves", [
      card("Energy on the move", [
        "A wave carries energy from place to place without carrying the stuff along. Water bobs up and down while the wave moves on.",
        "The frequency is how many waves pass each second, in hertz (Hz). The period is the time for one wave."],
        formula="period = 1 ÷ frequency", example="5 Hz: period = 1 ÷ 5 = 0.2 s"),
      card("Wavelength and amplitude", [
        "Wavelength is the distance from one peak to the next. Amplitude is how tall the wave is: bigger amplitude, more energy.",
        "Laps work like waves too: lap time is the period, laps per second is the frequency."],
        fact="Your engine note is a sound wave: its frequency rises as the engine spins faster."),
    ], circle("Laps as a wave", "Cruise control holds 40 m/s round the Skid Circle. One lap is like one wave: its time is the period."), [
      N("A wave has a frequency of {f} Hz. What is its period?", "1/f", "1 ÷ {f} = {1/f} s.", "period = 1 ÷ frequency", dict(f=5), dict(f=(2, 50, 2)), unit="s",
        where="abs(100/f - round(100/f)) < 0.000001"),
      N("{n} waves pass in {t} s. What is the frequency?", "n/t", "{n} ÷ {t} = {n/t} Hz.", "frequency = waves ÷ time", dict(n=20, t=4), dict(n=(10, 100, 10), t=(2, 10, 1)), unit="Hz"),
      C("What does a wave carry from place to place?", ["Energy", "Water", "Air", "Sand"], 0, "The material wobbles in place; the energy moves on.", "The stuff stays roughly where it is.",
        alts=[("A duck bobs on a wave. What happens to the duck?", ["It moves up and down", "It's carried across the pond", "It sinks", "It speeds away"], 0, "The wave passes; the duck bobs.")]),
      T("A bigger amplitude means the wave carries more energy.", True, "Taller waves carry more energy.", "Think of big ocean waves.",
        alts=[("Frequency is measured in metres.", False, "It's in hertz: waves per second."), ("Period and frequency are opposites: period = 1 ÷ frequency.", True, "One is the other upside down.")]),
    ], predict=est("i5-waves-predict", "One lap of the 1,005 m Skid Circle at 40 m/s is one 'period'. Guess how long it takes.", "lapTime", "s", "period = distance ÷ speed")),
    lesson("i5-wave-speed", "Wave speed", "pi-wave-speed", [
      card("The wave equation", [
        "A wave's speed is its frequency times its wavelength. Each second, f waves pass, each λ long.",
        "Sound in air travels at about 340 m/s. Light is almost a million times faster."],
        formula="v = f × λ", example="A 170 Hz sound in air: λ = 340 ÷ 170 = 2 m"),
      card("Distance, speed, time for waves", [
        "Waves obey distance = speed × time too. Sound takes 1 s to travel 340 m.",
        "That's why you see lightning before you hear thunder: light arrives almost instantly."],
        fact="Count the seconds after lightning and multiply by 340 to find how far away it was in metres."),
    ], timed(1020, 30, "A tenth of the speed of sound", "Sound would cross 1,020 m in 3 s. Your car must cross it in exactly 30 s: a tenth of sound's speed. Choose that speed."), [
      N("A wave has frequency {f} Hz and wavelength {l} m. What is its speed?", "f*l", "v = {f} × {l} = {f*l} m/s.", "v = f × λ", dict(f=170, l=2), dict(f=(10, 200, 10), l=(0.5, 5, 0.5)), unit="m/s"),
      N("Sound travels at 340 m/s. What is the wavelength of a {f} Hz note?", "340/f", "λ = 340 ÷ {f} = {340/f} m.", "λ = v ÷ f", dict(f=170), dict(f=(10, 340, 10)), unit="m",
        where="abs(34000/f - round(34000/f)) < 0.000001"),
      N("Thunder arrives {t} s after the lightning. How far away was it? (sound: 340 m/s)", "340*t", "340 × {t} = {340*t} m.", "distance = speed × time", dict(t=3), dict(t=(1, 10, 1)), unit="m"),
      T("Sound travels faster than light.", False, "Light is almost a million times faster.", "Which do you notice first in a storm?",
        alts=[("You see lightning before you hear the thunder.", True, "Light arrives almost instantly; sound takes longer."),
              ("Doubling the frequency at the same speed halves the wavelength.", True, "λ = v ÷ f.")]),
    ]),
    race("i5-race-midnight", "Race: Midnight Matinee", "midnight-matinee-2", "The aisle slalom, the seat hops and the balcony jump. Listen to the engine note rise and fall."),
  ]),
  ("i5u2", "Sound", [
    lesson("i5-sound", "Sound and echoes", "pi-sound", [
      card("Sound is a vibration", [
        "Sound is made by vibrations that push air molecules together and apart. It needs something to travel through: there's no sound in space.",
        "Loud sounds have big vibrations; high notes vibrate fast (high frequency)."],
        example="A guitar string vibrating 440 times a second plays the note A"),
      card("Echoes", [
        "An echo is sound bouncing back. The sound goes there and back, so it travels twice the distance.",
        "Bats, dolphins and car parking sensors use echoes to measure distances."],
        formula="distance to wall = speed × time ÷ 2", fact="Parking sensors beep faster as the echo time gets shorter."),
    ], launch(50, "Hear the engine climb", "The car launches from 0 to 50 m/s. Listen: the engine's note gets higher as it spins faster."), [
      N("An echo comes back after {t} s. Sound travels at 340 m/s. How far away is the wall?", "340*t/2", "340 × {t} ÷ 2 = {340*t/2} m.", "The sound goes there and back: halve the total.",
        dict(t=2), dict(t=(0.5, 6, 0.5)), unit="m"),
      N("A parking sensor hears an echo after {t} s. Sound: 340 m/s. How far is the wall, in metres?", "340*t/2", "340 × {t} ÷ 2 = {340*t/2} m.", "distance = speed × time ÷ 2",
        dict(t=0.01), dict(t=(0.01, 0.05, 0.01)), unit="m"),
      C("Why is there no sound in space?", ["There's no air to carry the vibrations", "It's too cold", "It's too dark", "Space is too big"], 0,
        "Sound needs a material to travel through.", "What does sound travel through?",
        alts=[("What makes a sound higher pitched?", ["Faster vibrations", "Bigger vibrations", "Slower vibrations", "Louder air"], 0, "Higher frequency means higher pitch.")]),
      T("A louder sound has bigger vibrations.", True, "Amplitude sets loudness.", "Loudness depends on amplitude.",
        alts=[("An echo travels the distance to the wall only once.", False, "It goes there and back."), ("Bats use echoes to find their way.", True, "That's called echolocation.")]),
    ], predict=est("i5-sound-predict", "Guess how many seconds the car takes to reach 50 m/s.", "time", "s", "Listen to the engine note.")),
    lesson("i5-doppler", "The Doppler effect", "pi-doppler", [
      card("Coming and going", [
        "When a sound source moves towards you, its waves bunch up: you hear a higher pitch. Moving away, they stretch out: a lower pitch.",
        "That's the 'neeeee-owwww' of a race car going past."],
        example="An ambulance siren drops in pitch as it passes you"),
      card("Faster means a bigger change", [
        "The faster the source moves, the bigger the change in pitch.",
        "Police speed guns and weather radar use the same idea with radio waves to measure speed."],
        fact="Astronomers use the Doppler effect with light to tell whether stars are moving towards us or away."),
    ], sprint("Neeee-owww", "The car blasts down the 1,700 m Drag Strip. To someone at the finish line, it would sound higher coming in and lower going away."), [
      C("A race car drives towards you. Its engine sounds…", ["higher than normal", "lower than normal", "the same", "silent"], 0, "Waves bunch up in front: higher frequency.",
        "Coming towards you, the waves get squashed.", alts=[("A siren moves away from you. It sounds…", ["lower", "higher", "the same", "louder and higher"], 0, "Waves stretch out behind it.")]),
      T("The faster a source moves, the bigger the Doppler change in pitch.", True, "More speed squashes or stretches the waves more.", "Think of a slow bike versus a race car.",
        alts=[("The Doppler effect only works with sound.", False, "It works with light and radio waves too."),
              ("Speed guns use the Doppler effect.", True, "They measure the change in reflected radio waves.")]),
      N("A car's engine note is {f} Hz when still. Coming towards you it sounds {d} Hz higher. What do you hear?", "f+d", "{f} + {d} = {f+d} Hz.", "Coming towards you: add the change.",
        dict(f=400, d=50), dict(f=(200, 600, 50), d=(20, 80, 10)), unit="Hz"),
      N("A note sounds {f+d} Hz coming towards you and {f-d} Hz going away. What is it when still (halfway)?", "f", "Halfway between {f+d} and {f-d} is {f} Hz.", "Take the average of the two.",
        dict(f=400, d=40), dict(f=(200, 600, 50), d=(10, 60, 10)), unit="Hz"),
    ], predict=est("i5-doppler-predict", "Guess the car's top speed on the strip (faster means a bigger Doppler shift).", "topSpeed", "m/s", "Watch the speedometer.")),
    race("i5-race-prism", "Race: Prism Ribbon", "prism-ribbon-2", "Star hoops, crystal hops and the planet spiral. Hear yourself coming."),
  ]),
])

WORLDS = [W2, W3, W4, W5]
