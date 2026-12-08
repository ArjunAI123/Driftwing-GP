from kit import *

S = "algebra-1"
CONCEPTS = [
    ("alg-functions", "Functions", "A function turns each input into exactly one output; reading and using f(x) notation."),
    ("alg-rate-tables", "Tables and rules", "Finding the rule behind a table of values and using it to fill gaps."),
    ("alg-line-equations", "Equations of lines", "Writing y = mx + b from a slope and a point, or from two points."),
    ("alg-direct-variation", "Direct variation", "Quantities in a fixed ratio: y = kx, through the origin."),
    ("alg-systems-graph", "Systems by graphing", "Two lines cross where both equations are true: when one car catches another."),
    ("alg-substitution", "Substitution", "Solving a system by putting one equation into the other."),
    ("alg-elimination", "Elimination", "Solving a system by adding or subtracting equations to remove a variable."),
    ("alg-system-word", "Systems in word problems", "Turning a story into two equations and solving them."),
    ("alg-exponents", "Exponent rules", "Powers, squares and the rules for multiplying, dividing and raising powers."),
    ("alg-scientific", "Scientific notation", "Writing very large and small numbers as a × 10ⁿ."),
    ("alg-exponential", "Exponential growth", "Multiplying by the same factor again and again: boosts, doubling and growth."),
    ("alg-roots", "Square roots", "Undoing a square, estimating roots, and using √ in formulas."),
    ("alg-polynomials", "Polynomials", "Adding, subtracting and multiplying expressions like 3x² + 2x − 5."),
    ("alg-factoring", "Factoring", "Writing expressions as products: common factors and x² + bx + c."),
    ("alg-quadratic-graphs", "Graphs of quadratics", "Parabolas: their shape, vertex and where they cross the axes."),
    ("alg-quadratic-solve", "Solving quadratics", "Solving x² equations by square roots, factoring and the quadratic formula."),
]

W2 = world("alg-function-freeway", S, "Function Freeway", "Functions, tables and lines", "#6f8bff", [
  ("a2u1", "Functions", [
    lesson("a2-functions", "Functions: in and out", "alg-functions", [
      card("A machine for numbers", [
        "A function takes an input and gives exactly one output. Put in a time, get out a distance.",
        "We write f(t) for \"the output when the input is t\". If f(t) = 25t, then f(4) means 25 × 4."],
        formula="f(t) = 25t → f(4) = 100", example="d(t) = 30t: d(10) = 30 × 10 = 300 m"),
      card("One input, one output", [
        "A function can't give two different answers for the same input. At a time of 5 s the car is in one place, not two.",
        "Different inputs can share an output, though: a car parked at the 100 m mark is there at 1 s, 2 s and 3 s."],
        fact="Race timing systems are functions: each gate time gives exactly one position on the track."),
    ], timed(750, 25, "Make d(25) = 750",
             "The car's distance is the function d(t) = v × t. Choose the speed v that makes d(25) = 750: the car must reach the 750 m gate at exactly 25 s."), [
      N("If f(x) = {a}x + {b}, what is f({x})?", "a*x+b", "f({x}) = {a} × {x} + {b} = {a*x+b}.", "Swap x for the number in brackets, then work it out.",
        dict(a=3, b=4, x=5), dict(a=(2, 9, 1), b=(1, 15, 1), x=(2, 12, 1))),
      N("d(t) = {v}t gives a car's distance in metres. What is d({t})?", "v*t", "d({t}) = {v} × {t} = {v*t} m.", "d(t) = v × t: put the time in for t.",
        dict(v=30, t=12), dict(v=(10, 40, 5), t=(3, 20, 1)), unit="m"),
      C("Which of these is NOT a function?", ["Each time → one position", "Each driver → one car number", "One time → two different speeds", "Each lap → one lap time"], 2,
        "A function gives one output for each input; two speeds at the same moment is impossible.", "A function never gives two outputs for the same input.",
        alts=[("Which of these is a function?", ["A time with two positions", "Each input giving exactly one output", "A speed with no time", "An output with no input"], 1,
               "That's the definition: each input gives exactly one output.")]),
      N("If g(x) = {a}x − {b} and g(x) = {a*x-b}, what is x?", "x", "{a}x − {b} = {a*x-b}, so {a}x = {a*x}, and x = {x}.", "Set the rule equal to the output and solve for x.",
        dict(a=4, b=6, x=7), dict(a=(2, 9, 1), b=(1, 12, 1), x=(2, 12, 1)), where="a*x-b > 0"),
    ], importance=3),
    lesson("a2-tables", "Tables and rules", "alg-rate-tables", [
      card("Spot the pattern", [
        "A table pairs inputs with outputs. If the output goes up by the same amount every time the input goes up by 1, the rule is linear.",
        "That steady change is the rate. Multiply by it, then check whether you need to add a starting amount."],
        formula="rule: output = rate × input + start", example="t: 0, 1, 2 → d: 50, 70, 90 means d = 20t + 50"),
      card("m/s to km/h is a table rule", [
        "10 m/s is 36 km/h, 20 m/s is 72 km/h, 30 m/s is 108 km/h. Each extra 10 m/s adds 36 km/h.",
        "So 1 m/s adds 3.6 km/h, and the rule is km/h = 3.6 × m/s, with nothing added."],
        fact="The cruise control only takes km/h, so you'll use this rule to set it."),
    ], cruise(25, "Use the table's rule", "The table says 10 m/s → 36 km/h and 20 m/s → 72 km/h. Find the rule, then set the cruise control in km/h so the car travels at 25 m/s."), [
      N("A table shows t = 0, 1, 2 and d = {s}, {s+r}, {s+2*r}. What is d when t = {t}?", "s+r*t", "The rule is d = {r}t + {s}, so d = {r} × {t} + {s} = {s+r*t}.",
        "Find how much d goes up each step (the rate) and where it starts.", dict(s=50, r=20, t=6), dict(s=(10, 100, 10), r=(5, 30, 5), t=(3, 10, 1))),
      N("10 m/s is 36 km/h and 20 m/s is 72 km/h. What is {v} m/s in km/h?", "v*3.6", "The rule is km/h = 3.6 × m/s: {v} × 3.6 = {v*3.6} km/h.", "Each 1 m/s adds 3.6 km/h.",
        dict(v=35), dict(v=(15, 50, 5)), unit="km/h"),
      C("A table goes x: 1, 2, 3 and y: {a+b}, {2*a+b}, {3*a+b}. Which rule fits?", ["y = {a}x + {b}", "y = {b}x + {a}", "y = {a+b}x", "y = x + {a+b}"], 0,
        "y goes up by {a} each step and y = {a+b} when x = 1, so y = {a}x + {b}.", "The step in y is the number in front of x.",
        dict(a=4, b=3), dict(a=(2, 9, 1), b=(1, 9, 1)), where="a != b"),
      T("A table with outputs 5, 10, 20, 40 follows a linear rule.", False, "The jumps are 5, 10, 20: they grow, so it isn't linear (it doubles each time).",
        "A linear rule goes up by the same amount every step.", alts=[("A table with outputs 7, 10, 13, 16 follows a linear rule.", True, "It goes up by 3 every time: linear."),
                                                                       ("A table with outputs 2, 4, 8, 16 goes up by the same amount each step.", False, "It doubles: the steps are 2, 4, 8.")]),
    ]),
    race("a2-race-backyard", "Race: Backyard Grand Prix", "backyard-grand-prix", "The hose slalom, the pool jump and the trampoline spiral. Every lap time is a function of your speed."),
  ]),
  ("a2u2", "Writing lines", [
    lesson("a2-lines", "Equations of lines", "alg-line-equations", [
      card("From slope and a point", [
        "To write a line's equation you need its slope m and one point on it. Then find b, the starting value, from y = mx + b.",
        "Put the point's x and y into y = mx + b and solve for b."],
        formula="b = y − m × x", example="Slope 3 through (2, 11): b = 11 − 3 × 2 = 5, so y = 3x + 5"),
      card("From two points", [
        "With two points, first find the slope: rise ÷ run. Then use either point to find b.",
        "On a speed–time graph, the line from launch gives the acceleration as its slope."],
        formula="m = (y₂ − y₁) ÷ (x₂ − x₁)"),
    ], launch(30, "A line from the launch", "The car launches from 0 to 30 m/s by itself. Its speed–time graph starts as a nearly straight line through (0, 0): its slope is the acceleration."), [
      N("A line has slope {m} and passes through ({x}, {m*x+b}). What is b, the starting value?", "b", "b = y − m × x = {m*x+b} − {m} × {x} = {b}.", "b = y − m × x",
        dict(m=3, x=2, b=5), dict(m=(2, 8, 1), x=(1, 6, 1), b=(1, 20, 1))),
      N("A line passes through (0, {b}) and ({x}, {b+m*x}). What is its slope?", "m", "Rise {m*x} over run {x}: slope = {m}.", "slope = change in y ÷ change in x",
        dict(b=4, m=5, x=3), dict(b=(1, 20, 1), m=(2, 9, 1), x=(2, 6, 1))),
      C("Which line has slope {m} and goes through (0, {b})?", ["y = {m}x + {b}", "y = {b}x + {m}", "y = {m}x − {b}", "y = {m+b}x"], 0,
        "Slope {m} is the number in front of x; crossing at (0, {b}) means b = {b}.", "In y = mx + b, m is the slope and b is where it crosses the y-axis.",
        dict(m=2, b=7), dict(m=(2, 9, 1), b=(1, 12, 1)), where="m != b"),
      N("A car passes the {s} m mark at t = 0 and the {s+v*t} m mark at t = {t} s at a steady speed. What is its speed?", "v",
        "Speed is the slope: ({s+v*t} − {s}) ÷ {t} = {v*t} ÷ {t} = {v} m/s.", "On a distance–time graph, the slope is the speed.",
        dict(s=100, v=25, t=8), dict(s=(50, 300, 50), v=(10, 40, 5), t=(2, 10, 1)), unit="m/s"),
    ], predict=est("a2-lines-predict", "Guess the slope of the speed–time line at the start: how many m/s will the car gain each second?", "accel", "m/s²", "The slope of a speed–time line is the acceleration.")),
    lesson("a2-direct", "Direct variation", "alg-direct-variation", [
      card("In proportion", [
        "Two quantities vary directly when one is always the same number times the other: y = kx. Double x and y doubles too.",
        "The graph is a straight line through (0, 0). At a steady speed, distance varies directly with time: d = vt."],
        formula="y = kx, so k = y ÷ x", example="300 m in 10 s: k = 300 ÷ 10 = 30, so d = 30t"),
      card("Using the constant", [
        "Once you know k, any other pair follows. If 3 laps take 150 s, then k = 50 s per lap and 7 laps take 350 s.",
        "If the line doesn't go through (0, 0), it isn't direct variation."],
        fact="Fuel used varies directly with distance at a steady speed: twice the distance, twice the fuel."),
    ], timed(1200, 40, "In direct proportion", "Distance varies directly with time: d = vt. The gate is 1,200 m away; choose v so the car arrives in exactly 40 s."), [
      N("y varies directly with x, and y = {k*a} when x = {a}. What is y when x = {b}?", "k*b", "k = {k*a} ÷ {a} = {k}, so y = {k} × {b} = {k*b}.", "Find k = y ÷ x first.",
        dict(k=6, a=4, b=9), dict(k=(2, 12, 1), a=(2, 10, 1), b=(2, 15, 1)), where="a != b"),
      N("{n} laps take {n*t} s at a steady pace. How long do {m} laps take?", "m*t", "{n*t} ÷ {n} = {t} s per lap, so {m} laps take {m*t} s.", "Find the time for one lap, then multiply.",
        dict(n=3, t=50, m=7), dict(n=(2, 6, 1), t=(30, 90, 5), m=(3, 12, 1)), unit="s", where="m != n"),
      T("y = 3x + 2 is a direct variation.", False, "It doesn't go through (0, 0): when x = 0, y = 2.", "Direct variation is y = kx, with nothing added.",
        alts=[("d = 25t is a direct variation.", True, "It's d = kt with k = 25, through (0, 0)."), ("y = 4x is a direct variation.", True, "It's y = kx with k = 4.")]),
      C("A car covers 60 m in 2 s at a steady speed. Which equation shows the direct variation?", ["d = 30t", "d = 60t", "d = 2t", "d = t + 58"], 0,
        "k = 60 ÷ 2 = 30, so d = 30t.", "k = d ÷ t", alts=[("A car covers 100 m in 4 s at a steady speed. Which equation fits?", ["d = 25t", "d = 4t", "d = 100t", "d = t + 96"], 0, "k = 100 ÷ 4 = 25.")]),
    ]),
    race("a2-race-arcade", "Race: Arcade Overload", "arcade-overload", "The pinball jump, the joystick loop and pixel city. Keep your lines straight and your slopes steady."),
  ]),
])

W3 = world("alg-systems-speedway", S, "Systems Speedway", "Two equations, one answer", "#38c9b7", [
  ("a3u1", "Where lines meet", [
    lesson("a3-graphing", "Systems by graphing", "alg-systems-graph", [
      card("Two cars, two lines", [
        "A system is two equations at once. Draw both lines: where they cross is the answer that makes both true.",
        "If a ghost car starts 200 m ahead at 25 m/s, its position is g = 200 + 25t. Yours, at speed v, is d = vt. You catch it where the lines meet."],
        formula="meet when vt = 200 + 25t", example="Ghost reaches 1,000 m at t = 800 ÷ 25 = 32 s"),
      card("Parallel lines never meet", [
        "If both lines have the same slope and different starts, they never cross: a car at the same speed never catches one that's ahead.",
        "If the lines are the same line, every point is an answer."],
        fact="Race strategists solve systems like this to plan when to overtake."),
    ], timed(1000, 32, "Catch the ghost", "A ghost car starts at the 200 m mark doing 25 m/s. Choose your speed so you catch it exactly at the 1,000 m gate. First find when the ghost gets there.", rng=(10, 60)), [
      N("A ghost car starts {h} m ahead at {g} m/s. When does it reach the {h+g*t} m gate?", "t", "It has {g*t} m to go at {g} m/s: {g*t} ÷ {g} = {t} s.", "time = distance still to go ÷ speed",
        dict(h=200, g=25, t=32), dict(h=(100, 400, 50), g=(10, 30, 5), t=(10, 40, 2)), unit="s"),
      N("y = {a}x + {b} and y = {c}x + {b+(a-c)*x}. At what x do the lines cross?", "x", "{a}x + {b} = {c}x + {b+(a-c)*x}, so {a-c}x = {(a-c)*x} and x = {x}.",
        "Set the two right-hand sides equal and solve for x.", dict(a=5, b=2, c=3, x=4), dict(a=(4, 9, 1), b=(1, 10, 1), c=(1, 3, 1), x=(1, 8, 1))),
      T("y = 2x + 1 and y = 2x + 5 cross at exactly one point.", False, "Same slope, different starts: they're parallel and never cross.", "Lines with the same slope are parallel.",
        alts=[("y = 3x + 2 and y = x + 6 cross at exactly one point.", True, "Different slopes always cross once: at x = 2."),
              ("Two cars at the same speed, one 50 m ahead, will meet.", False, "The gap stays 50 m: parallel lines.")]),
      C("You start at 0 m doing {v} m/s; a friend starts at {h} m doing {w} m/s. When do you meet?", ["{h/(v-w)} s", "{h/v} s", "{h/w} s", "{h/(v+w)} s"], 0,
        "{v}t = {h} + {w}t, so {v-w}t = {h} and t = {h/(v-w)} s.", "Set the two positions equal.", dict(v=30, h=100, w=20), dict(v=(25, 40, 5), h=(50, 200, 50), w=(10, 20, 5)),
        where="v > w"),
    ], importance=3),
    lesson("a3-substitution", "Substitution", "alg-substitution", [
      card("Put one into the other", [
        "When one equation already says what a letter equals, substitute it into the other equation. Then there's only one letter left.",
        "If y = 2x and x + y = 18, swap y for 2x: x + 2x = 18, so x = 6 and y = 12."],
        formula="y = 2x, x + y = 18 → 3x = 18", example="x = 6, y = 12"),
      card("Check both", [
        "Always put your answers back into both equations. If both come out true, you're done.",
        "Substitution works best when a letter is already on its own, like km/h = 3.6v."],
        fact="Your cruise control solves km/h = 3.6v every time you set it."),
    ], cruise(35, "Substitute and set", "Two facts: km/h = 3.6 × v, and the target is v = 35 m/s. Substitute to find the km/h setting, then type it in."), [
      N("y = {k}x and x + y = {x+k*x}. What is x?", "x", "Substitute: x + {k}x = {x+k*x}, so {k+1}x = {x+k*x} and x = {x}.", "Swap y for what it equals, then solve.",
        dict(k=2, x=6), dict(k=(2, 6, 1), x=(2, 15, 1))),
      N("y = x + {a} and 2x + y = {3*x+a}. What is x?", "x", "2x + (x + {a}) = {3*x+a}, so 3x = {3*x} and x = {x}.", "Put the expression for y in its place, then solve for x.",
        dict(a=4, x=5), dict(a=(1, 12, 1), x=(2, 15, 1))),
      N("km/h = 3.6v. If the cruise is set to {v*3.6} km/h, what is v in m/s?", "v", "{v*3.6} = 3.6v, so v = {v*3.6} ÷ 3.6 = {v} m/s.", "Substitute the km/h number and solve for v.",
        dict(v=35), dict(v=(10, 50, 5)), unit="m/s"),
      C("For y = 3x and x + y = 20, what do you get after substituting?", ["4x = 20", "3x = 20", "x + 3 = 20", "4y = 20"], 0, "x + 3x = 4x, so 4x = 20 (x = 5).",
        "Replace y with 3x.", alts=[("For y = 4x and x + y = 25, what do you get after substituting?", ["5x = 25", "4x = 25", "x + 4 = 25", "5y = 25"], 0, "x + 4x = 5x = 25.")]),
    ]),
    race("a3-race-ocean", "Race: Ocean Floor Drive", "ocean-floor-drive", "The reef run, the shipwreck loop and the lighthouse climb. Two routes, one finish line."),
  ]),
  ("a3u2", "Elimination and stories", [
    lesson("a3-elimination", "Elimination", "alg-elimination", [
      card("Add the equations", [
        "If one equation has +y and the other has −y, add them: the y's cancel and you're left with x.",
        "v + w = 70 and v − w = 10 add to 2v = 80, so v = 40, then w = 30."],
        formula="(v + w) + (v − w) = 2v", example="2v = 80 → v = 40"),
      card("Make them match first", [
        "Sometimes you multiply an equation first so a letter cancels. 2x + y = 11 and x + y = 7: subtract them to get x = 4.",
        "Pick whichever is quicker: elimination or substitution."]),
    ], timed(800, 20, "Solve, then drive", "Solve v + w = 70 and v − w = 10 to find v. Then check it: at v m/s the car should reach the 800 m gate in exactly 20 s.", rng=(10, 70)), [
      N("x + y = {x+y} and x − y = {x-y}. What is x?", "x", "Add them: 2x = {2*x}, so x = {x}.", "Add the equations so y cancels.",
        dict(x=40, y=30), dict(x=(10, 40, 1), y=(1, 9, 1))),
      N("2x + y = {2*x+y} and x + y = {x+y}. What is x?", "x", "Subtract: (2x + y) − (x + y) = x = {2*x+y} − {x+y} = {x}.", "Subtract one equation from the other so y cancels.",
        dict(x=4, y=3), dict(x=(2, 15, 1), y=(1, 12, 1))),
      N("a + b = {a+b} and a − b = {a-b}. What is b?", "b", "Add: 2a = {2*a}, a = {a}. Then b = {a+b} − {a} = {b}.", "Find a by adding, then put it back in.",
        dict(a=9, b=4), dict(a=(5, 20, 1), b=(1, 4, 1))),
      T("Adding x + y = 10 and x − y = 4 gives 2x = 14.", True, "The y's cancel: 2x = 14, so x = 7.", "+y and −y cancel when you add.",
        alts=[("Adding x + y = 9 and x − y = 3 gives 2y = 12.", False, "The y's cancel, not the x's: 2x = 12."),
              ("Subtracting x + y = 8 from 2x + y = 13 gives x = 5.", True, "(2x + y) − (x + y) = x = 13 − 8 = 5.")]),
    ]),
    lesson("a3-stories", "Systems in stories", "alg-system-word", [
      card("Two unknowns, two facts", [
        "A story with two unknowns needs two equations. Give each unknown a letter, then write one equation per fact.",
        "\"Two laps took 90 s in total, and the second was 10 s slower\": a + b = 90 and b = a + 10."],
        formula="a + b = 90, b = a + 10", example="2a + 10 = 90 → a = 40 s, b = 50 s"),
      card("Check it makes sense", [
        "Put your answers back into the story. Times can't be negative and the numbers should be about right.",
        "Average speed for a two-part run is total distance ÷ total time, not the average of the two speeds."],
        fact="Teams use systems to split a race distance between fast and slow sections."),
    ], sprint("Two parts, one run", "The car speeds up, then holds its top speed. Afterwards, compare the slow start and the fast finish of the 1,700 m."),
    [
      N("Two laps took {2*a+d} s in total. The second was {d} s slower than the first. How long was the first lap?", "a", "a + (a + {d}) = {2*a+d}, so 2a = {2*a} and a = {a} s.",
        "Write a + b = total and b = a + difference.", dict(a=40, d=10), dict(a=(30, 60, 1), d=(2, 12, 1)), unit="s"),
      N("Tickets: adults cost {p} and kids cost {q}. {n} tickets cost {p*a+q*(n-a)} in total. How many adult tickets?", "a",
        "{p}a + {q}({n} − a) = {p*a+q*(n-a)}, so {p-q}a = {(p-q)*a} and a = {a}.", "Let a be adults and n − a be kids.",
        dict(p=8, q=5, n=10, a=4), dict(p=(6, 12, 1), q=(2, 5, 1), n=(8, 15, 1), a=(1, 7, 1))),
      N("A car drives {d1} m in {t1} s, then {d2} m in {t2} s. What is its average speed for the whole trip?", "(d1+d2)/(t1+t2)",
        "Total distance {d1+d2} m ÷ total time {t1+t2} s = {(d1+d2)/(t1+t2)} m/s.", "Average speed = total distance ÷ total time.",
        dict(d1=300, t1=20, d2=700, t2=20), dict(d1=(100, 500, 100), t1=(10, 20, 10), d2=(300, 900, 100), t2=(10, 30, 10)), unit="m/s"),
      C("\"Two numbers add to 30; one is twice the other.\" Which system fits?", ["x + y = 30, y = 2x", "x + y = 2, y = 30x", "xy = 30, y = x + 2", "x − y = 30, y = 2x"], 0,
        "\"Add to 30\" is x + y = 30, and \"twice the other\" is y = 2x.", "Write one equation for each fact.",
        alts=[("\"Two lap times add to 100 s; one is 20 s more than the other.\" Which system fits?", ["a + b = 100, b = a + 20", "a + b = 20, b = 100a", "a − b = 100, b = 20", "ab = 100, b = a"], 0, "Total 100: a + b = 100; 20 s more: b = a + 20.")]),
    ], predict=est("a3-stories-predict", "The car starts slowly and then holds a high top speed. Guess its average speed over the 1,700 m.", "avgSpeed", "m/s", "Average speed = total distance ÷ total time.")),
    race("a3-race-midnight", "Race: Midnight Matinee", "midnight-matinee-2", "The aisle slalom, the seat hops and the balcony jump. Plan where to overtake."),
  ]),
])

W4 = world("alg-power-plaza", S, "Power Plaza", "Exponents, growth and roots", "#ff7ccf", [
  ("a4u1", "Exponents", [
    lesson("a4-exponents", "Exponent rules", "alg-exponents", [
      card("Powers are repeated multiplying", [
        "x² means x × x and x³ means x × x × x. The small number is the exponent: how many times to multiply.",
        "Speed squared turns up all over physics: stopping distance is v² ÷ (2a)."],
        formula="xᵃ × xᵇ = xᵃ⁺ᵇ    xᵃ ÷ xᵇ = xᵃ⁻ᵇ    (xᵃ)ᵇ = xᵃᵇ", example="2³ × 2² = 2⁵ = 32"),
      card("Squares grow fast", [
        "Double a number and its square is 4 times bigger; triple it and the square is 9 times bigger.",
        "That's why going a little faster needs a lot more room to stop."],
        fact="From 40 m/s with 20 m/s² brakes, the car needs 40² ÷ 40 = 40 m to stop."),
    ], stopbox(40, 20, "Squared brakes", "The car cruises at 40 m/s and the brakes slow it at 20 m/s². Work out v² ÷ (2a) to choose where the brakes come on.", "a4-exponents-predict"), [
      N("What is {a} squared?", "a^2", "{a}² = {a} × {a} = {a^2}.", "Squaring means multiplying a number by itself.", dict(a=12), dict(a=(4, 25, 1))),
      N("2^{p} × 2^{q} = 2^n. What is n?", "p+q", "Add the exponents when multiplying: {p} + {q} = {p+q}.", "xᵃ × xᵇ = xᵃ⁺ᵇ", dict(p=3, q=2), dict(p=(2, 9, 1), q=(2, 9, 1))),
      N("A car at {v} m/s brakes at {b} m/s². How far does it need to stop? (v² ÷ 2b)", "v^2/(2*b)", "{v}² ÷ (2 × {b}) = {v^2} ÷ {2*b} = {v^2/(2*b)} m.", "Square the speed, then divide by 2 × braking.",
        dict(v=40, b=20), dict(v=(10, 40, 2), b=(4, 20, 2)), unit="m"),
      C("If your speed triples, v² becomes…", ["3 times bigger", "6 times bigger", "9 times bigger", "27 times bigger"], 2, "Speed is squared: 3² = 9.", "Square the factor.",
        alts=[("If your speed doubles, v² becomes…", ["2 times bigger", "4 times bigger", "8 times bigger", "the same"], 1, "2² = 4.")]),
    ], importance=3),
    lesson("a4-scientific", "Scientific notation", "alg-scientific", [
      card("Big numbers, short", [
        "Scientific notation writes a number as a × 10ⁿ, with a between 1 and 10. 1,700 = 1.7 × 10³.",
        "The exponent counts how many places the decimal point moves."],
        formula="a × 10ⁿ, 1 ≤ a < 10", example="300,000,000 m/s = 3 × 10⁸ m/s (the speed of light)"),
      card("Small numbers too", [
        "A negative exponent means a small number: 0.002 = 2 × 10⁻³.",
        "To multiply, multiply the front numbers and add the exponents: (2 × 10³) × (3 × 10²) = 6 × 10⁵."],
        fact="Light could race round the Drag Strip about 176,000 times in one second."),
    ], sprint("Distance in powers of ten", "The car drives the Drag Strip. The area under the speed–time graph is the distance: about 1.7 × 10³ m.", graph="area"), [
      N("{a} × 10^{n} is written out in full. How many zeros come after the {a}?", "n", "× 10^{n} adds {n} zeros: {a} followed by {n} zeros.", "10ⁿ is 1 followed by n zeros.",
        dict(a=3, n=8), dict(a=(2, 9, 1), n=(2, 9, 1))),
      N("(2 × 10^{p}) × (3 × 10^{q}) = 6 × 10^n. What is n?", "p+q", "Multiply 2 × 3 = 6 and add the exponents: {p} + {q} = {p+q}.", "Multiply the front numbers, add the exponents.",
        dict(p=3, q=2), dict(p=(1, 9, 1), q=(1, 9, 1))),
      C("Which is {a*1000} in scientific notation?", ["{a} × 10³", "{a} × 10⁴", "{a*10} × 10²", "{a} × 10²"], 0, "{a*1000} = {a} × 1,000 = {a} × 10³.",
        "a must be between 1 and 10.", dict(a=4), dict(a=(2, 9, 1))),
      T("0.005 = 5 × 10⁻³.", True, "The decimal point moves 3 places right: 5 × 10⁻³.", "A negative exponent means a small number.",
        alts=[("0.04 = 4 × 10⁻².", True, "Two places: 4 × 10⁻²."), ("2,500 = 25 × 10².", False, "In scientific notation the front number must be under 10: 2.5 × 10³.")]),
    ], predict=est("a4-scientific-predict", "The area under the speed–time graph will be the distance. Guess it (it's about 1.7 × 10³).", "area", "m", "It should match the strip's length.")),
    race("a4-race-cascade", "Race: Cascade Caverns", "cascade-caverns-2", "Island hops, the cliff tunnel and the cascade glide. Big drops, big numbers."),
  ]),
  ("a4u2", "Growth and roots", [
    lesson("a4-growth", "Exponential growth", "alg-exponential", [
      card("Multiply, multiply, multiply", [
        "Exponential growth multiplies by the same factor each step. Each boost ring multiplies your speed by 1.5.",
        "After n steps, the amount is start × factorⁿ."],
        formula="amount = start × factorⁿ", example="40 × 1.5² = 40 × 2.25 = 90"),
      card("Doubling", [
        "Something that doubles every step grows 2, 4, 8, 16, 32... After 10 doublings it's over 1,000 times bigger.",
        "Linear growth adds the same amount; exponential growth multiplies. Exponential always wins in the end."],
        fact="Real boost rings stop at a speed limit, or exponential growth would launch you into orbit."),
    ], rings("Growth rings", "Glide off the pyramid and tilt through the yellow ring. It multiplies your speed by 1.5."), [
      N("Start at {s} m/s and pass through {n} rings, each × 1.5 (with no limit). What speed do you reach?", "s*1.5^n", "{s} × 1.5^{n} = {s*1.5^n} m/s.", "Multiply by 1.5 once for each ring.",
        dict(s=40, n=2), dict(s=(20, 80, 4), n=(1, 3, 1)), unit="m/s"),
      N("A number doubles {n} times starting from {s}. What does it reach?", "s*2^n", "{s} × 2^{n} = {s} × {2^n} = {s*2^n}.", "amount = start × 2ⁿ", dict(s=3, n=5), dict(s=(1, 9, 1), n=(2, 8, 1))),
      C("Which grows exponentially?", ["Adding 5 every lap", "Doubling every lap", "Staying at 40", "Subtracting 2 every lap"], 1, "Doubling multiplies by the same factor each time.",
        "Exponential means multiplying by the same number each step.", alts=[("Which grows exponentially?", ["×1.5 at every ring", "+10 every second", "the same every lap", "−3 every turn"], 0, "Multiplying by 1.5 each time is exponential.")]),
      T("After 3 doublings, an amount is 6 times bigger.", False, "2 × 2 × 2 = 8 times bigger.", "Doubling n times multiplies by 2ⁿ.",
        alts=[("After 4 doublings, an amount is 16 times bigger.", True, "2⁴ = 16."), ("Multiplying by 1.5 twice makes something 3 times bigger.", False, "1.5 × 1.5 = 2.25.")]),
    ], predict=est("a4-growth-predict", "You'll reach the ring at about 70 m/s and it multiplies speed by 1.5. Guess your speed after it.", "ringOut", "m/s", "× 1.5 once.")),
    lesson("a4-roots", "Square roots", "alg-roots", [
      card("Undo a square", [
        "The square root of a number is what you square to get it: √49 = 7 because 7² = 49.",
        "Perfect squares have whole-number roots: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100."],
        formula="√(x²) = x", example="√144 = 12"),
      card("Roots in formulas", [
        "Time to fall from rest is t = √(2h ÷ g). On Planet Apex, a 12 m drop takes √(24 ÷ 24) = 1 s.",
        "To estimate a root, find the perfect squares either side: √50 is a bit more than 7."],
        fact="Planet Apex's g is 24 m/s², so falls are short: that's why your jumps snap back down."),
    ], mesa("Rooted in the air", "Cruise control holds 70 m/s over the mesas. The time in the air comes from a square root: t = √(2h ÷ g)."), [
      N("What is √{a^2}?", "a", "{a}² = {a^2}, so √{a^2} = {a}.", "Which number times itself makes it?", dict(a=13), dict(a=(4, 30, 1))),
      N("On Planet Apex (g = 24), how long does a {12*t^2} m fall take from rest? t = √(2h ÷ g)", "t", "√(2 × {12*t^2} ÷ 24) = √{t^2} = {t} s.", "t = √(2h ÷ g)",
        dict(t=1), dict(t=(0.5, 3, 0.5)), unit="s"),
      C("√50 is between which two whole numbers?", ["6 and 7", "7 and 8", "8 and 9", "24 and 26"], 1, "7² = 49 and 8² = 64, so √50 is between 7 and 8.",
        "Find the perfect squares either side.", alts=[("√90 is between which two whole numbers?", ["8 and 9", "9 and 10", "10 and 11", "44 and 46"], 1, "81 < 90 < 100.")]),
      T("√(9 + 16) = 3 + 4.", False, "√25 = 5, but 3 + 4 = 7. You can't split a root over a +.", "Add inside the root first.",
        alts=[("√(36) × √(4) = √(144).", True, "6 × 2 = 12 = √144."), ("√(25 + 144) = 13.", True, "√169 = 13.")]),
    ], predict=est("a4-roots-predict", "At 70 m/s off the first mesa, guess how many seconds the car spends in the air.", "airtime", "s", "It comes from t = √(2h ÷ g).")),
    race("a4-race-starfall", "Race: Starfall Ridge", "starfall-ridge-2", "Switchbacks, the observatory loop and the valley glide. Star distances need powers of ten."),
  ]),
])

W5 = world("alg-polynomial-peaks", S, "Polynomial Peaks", "Polynomials and quadratics", "#ffab40", [
  ("a5u1", "Polynomials", [
    lesson("a5-polynomials", "Polynomials", "alg-polynomials", [
      card("Terms and like terms", [
        "A polynomial is a sum of terms like 3x², 2x and −5. Like terms have the same letter and power, and only they combine.",
        "(3x² + 2x) + (x² + 5x) = 4x² + 7x."],
        formula="ax² + bx + c", example="(2x + 3) + (4x − 1) = 6x + 2"),
      card("Multiplying brackets", [
        "Multiply every term in one bracket by every term in the other, then collect like terms.",
        "(x + 2)(x + 3) = x² + 3x + 2x + 6 = x² + 5x + 6."],
        formula="(x + a)(x + b) = x² + (a + b)x + ab"),
    ], launch(45, "Distance is a polynomial", "From rest, distance is d = ½at²: a polynomial in t. The car launches to 45 m/s; watch how quickly the distance grows."), [
      N("(x + {a})(x + {b}) = x² + px + q. What is q?", "a*b", "q = {a} × {b} = {a*b}.", "(x + a)(x + b) = x² + (a + b)x + ab", dict(a=2, b=3), dict(a=(1, 9, 1), b=(1, 9, 1))),
      N("(x + {a})(x + {b}) = x² + px + q. What is p?", "a+b", "p = {a} + {b} = {a+b}.", "p is the sum of the two numbers.", dict(a=4, b=5), dict(a=(1, 12, 1), b=(1, 12, 1))),
      N("Simplify ({a}x + {b}) + ({c}x + {d}). What number goes in front of x?", "a+c", "Like terms: {a}x + {c}x = {a+c}x (and {b} + {d} = {b+d}).", "Add only the x terms together.",
        dict(a=2, b=3, c=4, d=1), dict(a=(1, 9, 1), b=(1, 9, 1), c=(1, 9, 1), d=(1, 9, 1))),
      N("Work out {a}x² + {b}x when x = {x}.", "a*x^2+b*x", "{a} × {x^2} + {b} × {x} = {a*x^2} + {b*x} = {a*x^2+b*x}.", "Square x first, then multiply and add.",
        dict(a=3, b=2, x=4), dict(a=(1, 6, 1), b=(1, 9, 1), x=(2, 8, 1))),
    ], predict=est("a5-polynomials-predict", "Guess how many seconds the car takes to reach 45 m/s from a standstill.", "time", "s", "Watch the clock!")),
    lesson("a5-factoring", "Factoring", "alg-factoring", [
      card("Take out the common factor", [
        "Factoring is multiplying backwards. 6x + 9 = 3(2x + 3) because 3 goes into both terms.",
        "Always look for a common factor first."],
        formula="ab + ac = a(b + c)", example="4x² + 8x = 4x(x + 2)"),
      card("x² + bx + c", [
        "To factor x² + bx + c, find two numbers that multiply to c and add to b.",
        "x² + 7x + 12: 3 × 4 = 12 and 3 + 4 = 7, so it's (x + 3)(x + 4)."],
        formula="x² + bx + c = (x + m)(x + n), mn = c, m + n = b", fact="Factoring is how you find where a jump's curve meets the ground."),
    ], stopbox(36, 18, "Factor in the brakes", "The car cruises at 36 m/s with 18 m/s² brakes. 36² ÷ 36 factors neatly: work it out and set the brakes.", "a5-factoring-predict"), [
      N("x² + {m+n}x + {m*n} = (x + {m})(x + k). What is k?", "n", "{m} × k = {m*n} and {m} + k = {m+n}, so k = {n}.", "Find two numbers that multiply to c and add to b.",
        dict(m=3, n=4), dict(m=(1, 9, 1), n=(1, 9, 1))),
      N("{a*b}x + {a*c} = {a}(px + q). What is p?", "b", "Take {a} out: {a*b}x ÷ {a} = {b}x, so p = {b}.", "Divide each term by the common factor.",
        dict(a=3, b=2, c=3), dict(a=(2, 9, 1), b=(1, 9, 1), c=(1, 9, 1))),
      C("Which is x² + {m+n}x + {m*n} factored?", ["(x + {m})(x + {n})", "(x + {m+n})(x + 1)", "(x + {m*n})(x + 1)", "(x − {m})(x − {n})"], 0,
        "{m} × {n} = {m*n} and {m} + {n} = {m+n}.", "Two numbers that multiply to c and add to b.", dict(m=2, n=5), dict(m=(1, 9, 1), n=(1, 9, 1)), where="m != n and m*n != m+n"),
      T("4x + 10 = 2(2x + 5).", True, "2 × 2x = 4x and 2 × 5 = 10.", "Multiply the bracket back out to check.",
        alts=[("6x + 9 = 3(2x + 9).", False, "3 × 9 = 27, not 9. It's 3(2x + 3)."), ("x² + 5x + 6 = (x + 2)(x + 3).", True, "2 × 3 = 6 and 2 + 3 = 5.")]),
    ]),
    race("a5-race-skybazaar", "Race: Sky Bazaar", "sky-bazaar", "Rope bridges, island jumps and the minaret corkscrew. Break the lap into factors."),
  ]),
  ("a5u2", "Quadratics", [
    lesson("a5-parabolas", "Graphs of quadratics", "alg-quadratic-graphs", [
      card("The parabola", [
        "y = ax² + bx + c makes a U-shaped curve called a parabola. If a is negative it's upside down, like a jump.",
        "The turning point is the vertex: the top of the jump or the bottom of the U."],
        formula="vertex at x = −b ÷ (2a)", example="y = x² − 6x: vertex at x = 6 ÷ 2 = 3"),
      card("Where it crosses", [
        "Where the parabola crosses the x-axis, y = 0: those are the roots. A jump's roots are take-off and landing.",
        "A parabola can cross twice, touch once, or miss the x-axis completely."],
        fact="Every jump you make traces a parabola, because height = ½gt² downwards while you move steadily across."),
    ], mesa("Draw a parabola", "Cruise control holds 70 m/s over the mesas. Each jump is a parabola; the game times it and measures how far it goes."), [
      N("For y = x² − {2*h}x + {c}, at what x is the vertex?", "h", "x = −b ÷ (2a) = {2*h} ÷ 2 = {h}.", "Vertex at x = −b ÷ (2a)", dict(h=3, c=1), dict(h=(1, 9, 1), c=(1, 9, 1))),
      N("Work out y = {a}x² for x = {x}.", "a*x^2", "{a} × {x}² = {a} × {x^2} = {a*x^2}.", "Square x, then multiply by the number in front.", dict(a=2, x=5), dict(a=(1, 6, 1), x=(2, 9, 1))),
      C("Which parabola opens downwards, like a jump?", ["y = −2x² + 3", "y = 2x² + 3", "y = x² − 4", "y = 3x²"], 0, "A negative number in front of x² turns it upside down.",
        "Look at the sign of the x² term.", alts=[("Which opens upwards?", ["y = 4x² − 1", "y = −x² + 2", "y = −3x²", "y = −x² − x"], 0, "Positive x² term: U-shaped.")]),
      N("y = (x − {p})(x − {q}). At what positive x values is y = 0? Give the larger one.", "max(p, q)", "y = 0 when x = {p} or x = {q}; the larger is {max(p, q)}.", "A product is 0 when one bracket is 0.",
        dict(p=2, q=5), dict(p=(1, 9, 1), q=(1, 9, 1)), where="p != q"),
    ], predict=est("a5-parabolas-predict", "At 70 m/s over the first mesa gap, guess how far the parabola carries the car (in metres).", "flightDistance", "m", "distance across = speed × airtime.")),
    lesson("a5-solving", "Solving quadratics", "alg-quadratic-solve", [
      card("Square roots and factoring", [
        "x² = 49 has two answers: 7 and −7. Take the square root and remember the ±.",
        "If it factors, set each bracket to 0: (x − 3)(x + 5) = 0 gives x = 3 or x = −5."],
        formula="x² = k → x = ±√k", example="x² − 9 = 0 → x = 3 or −3"),
      card("The quadratic formula", [
        "Any ax² + bx + c = 0 can be solved with the formula. The part under the root, b² − 4ac, says how many answers there are.",
        "In physics, you often keep only the positive answer: time can't be negative."],
        formula="x = (−b ± √(b² − 4ac)) ÷ 2a", fact="Engineers use the formula to find when a falling car lands."),
    ], gap("Find the boundary speed", "Pick a speed between 50 and 80 m/s. The car must fly at least 40 m to clear the gap: hunt for the smallest speed that works."), [
      N("x² = {a^2}. What is the positive answer?", "a", "√{a^2} = {a} (and −{a} also works).", "Take the square root of both sides.", dict(a=8), dict(a=(3, 20, 1))),
      N("x² − {p+q}x + {p*q} = 0. What is the larger answer?", "max(p, q)", "It factors as (x − {p})(x − {q}) = 0, so x = {p} or {q}.", "Find two numbers that multiply to the last number and add to the middle one.",
        dict(p=2, q=5), dict(p=(1, 9, 1), q=(1, 9, 1)), where="p != q"),
      N("For x² + {b}x + {c} = 0, what is b² − 4ac?", "b^2-4*c", "{b}² − 4 × 1 × {c} = {b^2} − {4*c} = {b^2-4*c}.", "Here a = 1: work out b² − 4c.",
        dict(b=6, c=5), dict(b=(4, 12, 1), c=(1, 8, 1)), where="b^2-4*c > 0"),
      T("x² = 25 has exactly one answer.", False, "It has two: 5 and −5.", "Remember the ±.",
        alts=[("(x − 4)(x + 1) = 0 has answers 4 and −1.", True, "Each bracket can be 0."), ("x² + 1 = 0 has a real answer.", False, "x² can't be −1 for real numbers.")]),
    ]),
    race("a5-race-neon", "Race: Neon Helix", "neon-helix-2", "The tower helix, neon hops and the corkscrew. Every hop is a parabola."),
  ]),
])

WORLDS = [W2, W3, W4, W5]
