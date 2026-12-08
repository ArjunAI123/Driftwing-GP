"""Tools for writing Formula Labs Education lessons compactly, with every question checked.

A numeric question is written once as a template: the original numbers fill it for the lesson,
and the ranges make "the same question with new numbers" for retries. Everything is evaluated
here (the same expression rules as the Swift `Expr`) so a wrong or messy answer stops the build.
"""
import math, random, re, copy

# ---------------------------------------------------------------- expressions
def ev(expr, env):
    e = expr.replace("^", "**").replace("−", "-").replace("×", "*").replace("÷", "/")
    return eval(e, {"__builtins__": {}}, {**env, "sqrt": math.sqrt, "round": lambda x: math.floor(x + 0.5),
                                          "min": min, "max": max, "abs": abs})

def fmt(v):
    r = round(v * 100) / 100
    s = f"{abs(r):,.2f}".rstrip("0").rstrip(".") if abs(r) >= 1000 else f"{abs(r):.2f}".rstrip("0").rstrip(".")
    return ("−" if r < 0 else "") + s

def fill(t, env):
    return re.sub(r"\{([^}]*)\}", lambda m: fmt(ev(m.group(1), env)), t)

def clean(v): return abs(v * 100 - round(v * 100)) < 1e-6

def swift_where(w):
    """The Swift evaluator has no and/or: A and B → (A)*(B)."""
    if w and " and " in w: w = "*".join(f"({p.strip()})" for p in w.split(" and "))
    return w

# ---------------------------------------------------------------- questions
class Q:
    """kind: numeric | choice | trueFalse."""
    def __init__(self, kind, **kw): self.kind = kind; self.kw = kw

def N(prompt, answer, explain, hint, orig, ranges, unit=None, where=None, tol=None):
    """Numeric question from a template. `orig` fills the lesson's version; `ranges` = {var: (lo, hi, step)}."""
    return Q("numeric", prompt=prompt, answer=answer, explain=explain, hint=hint, orig=orig, ranges=ranges, unit=unit, where=where, tol=tol)

def C(prompt, choices, correct, explain, hint, orig=None, ranges=None, where=None, alts=None):
    """Choice question. With orig/ranges it's a template; `alts` = [(prompt, choices, correct, explain)] fixed alternates."""
    return Q("choice", prompt=prompt, choices=choices, correct=correct, explain=explain, hint=hint, orig=orig or {}, ranges=ranges, where=where, alts=alts or [])

def T(prompt, truth, explain, hint, orig=None, ranges=None, where=None, alts=None):
    """True/false. `truth` is an expression (template) or True/False; `alts` = [(prompt, True/False, explain)]."""
    return Q("trueFalse", prompt=prompt, truth=truth, explain=explain, hint=hint, orig=orig or {}, ranges=ranges, where=where, alts=alts or [])

def _draws(ranges, seed, n=300):
    rng = random.Random(seed)
    for _ in range(n):
        yield {k: lo + st * rng.randint(0, round((hi - lo) / st)) for k, (lo, hi, st) in sorted(ranges.items())}

def build_question(qid, q):
    kw = q.kw
    env = kw["orig"]
    out = {"id": qid, "type": q.kind, "prompt": fill(kw["prompt"], env), "explain": fill(kw["explain"], env), "hint": kw["hint"]}
    retries = []
    if q.kind == "numeric":
        v = ev(kw["answer"], env)
        assert clean(v), f"{qid}: original answer {v} isn't clean"
        out["value"] = round(v, 6)
        out["tolerance"] = kw["tol"] if kw["tol"] is not None else (0.05 if abs(v) < 5 and not float(v).is_integer() else 0.5)
        if kw["unit"]: out["unit"] = kw["unit"]
        r = {"vars": {k: list(map(float, t)) for k, t in kw["ranges"].items()}, "prompt": kw["prompt"], "answer": kw["answer"], "explain": kw["explain"]}
        if kw["where"]: r["where"] = swift_where(kw["where"])
        retries.append(r)
    elif q.kind == "choice":
        cs = [fill(c, env) for c in kw["choices"]]
        assert len(set(cs)) == len(cs), f"{qid}: duplicate choices {cs}"
        out["choices"] = cs; out["correct"] = kw["correct"]
        if kw["ranges"]:
            r = {"vars": {k: list(map(float, t)) for k, t in kw["ranges"].items()}, "prompt": kw["prompt"], "choices": kw["choices"], "correct": kw["correct"], "explain": kw["explain"]}
            if kw["where"]: r["where"] = swift_where(kw["where"])
            retries.append(r)
        for (p, ch, k, ex) in kw["alts"]:
            assert len(set(ch)) == len(ch)
            retries.append({"prompt": p, "choices": ch, "correct": k, "explain": ex})
    else:
        t = kw["truth"]
        out["truth"] = bool(ev(t, env)) if isinstance(t, str) else bool(t)
        if kw["ranges"]:
            r = {"vars": {k: list(map(float, t)) for k, t in kw["ranges"].items()}, "prompt": kw["prompt"], "truth": t, "explain": kw["explain"]}
            if kw["where"]: r["where"] = swift_where(kw["where"])
            retries.append(r)
        for (p, tr, ex) in kw["alts"]:
            retries.append({"prompt": p, "truth": "1" if tr else "0", "explain": ex})
    assert retries, f"{qid}: needs ranges or alternates for retries"
    # every templated retry must give plenty of clean versions
    for r in retries:
        if "vars" not in r: continue
        ok = 0
        for env2 in _draws({k: tuple(v) for k, v in r["vars"].items()}, qid):
            if r.get("where") and not ev(r["where"].replace(")*(", ") and ("), env2): continue
            if q.kind == "numeric" and not clean(ev(r["answer"], env2)): continue
            if q.kind == "choice":
                cs2 = [fill(c, env2) for c in r["choices"]]
                if len(set(cs2)) != len(cs2): continue
            fill(r["prompt"], env2); fill(r["explain"], env2)
            ok += 1
        assert ok >= 20, f"{qid}: only {ok} clean retry versions"
    out["retries"] = retries
    return out

# ---------------------------------------------------------------- activities (tested setups)
def sprint(title, briefing, graph="speed"):
    return {"kind": "sprint", "track": "practice-straight", "title": title, "briefing": briefing, "goal": "Finish the 1,700 m sprint", "graph": graph, "timeLimit": 90}

def launch(target, title, briefing):
    return {"kind": "launch", "track": "practice-straight", "title": title, "briefing": briefing, "goal": f"Reach {target} m/s", "target": target, "graph": "speed", "timeLimit": 30}

def timed(distance, target, title, briefing, rng=(10, 80), circle=False):
    a = {"kind": "timedRun", "track": "practice-circle" if circle else "practice-straight", "title": title, "briefing": briefing,
         "goal": f"{fmt(distance)} m in exactly {fmt(target)} s", "distance": distance, "target": target, "tolerance": 1,
         "choiceRange": list(rng), "assist": 0.5 if circle else 1, "timeLimit": target + 25}
    if circle: a["laps"] = 1
    v = distance / target
    assert rng[0] <= v <= rng[1], f"timed run speed {v} outside {rng}"
    return a

def stopbox(cruise, brake, title, briefing, pid, rng=(10, 90)):
    d = cruise ** 2 / (2 * brake)
    assert clean(d) and rng[0] <= d <= rng[1], f"stop distance {d}"
    return {"kind": "stopInBox", "track": "practice-straight", "title": title, "briefing": briefing, "goal": "Stop inside the box",
            "cruise": cruise, "brake": brake, "boxAt": 1200, "boxHalf": 6, "choiceRange": list(rng), "label": f"Lesson brakes: {fmt(brake)} m/s²", "timeLimit": 70,
            "predict": {"id": pid, "type": "numeric", "prompt": f"From {fmt(cruise)} m/s with brakes of {fmt(brake)} m/s², how many metres does the car need to stop?",
                        "value": d, "tolerance": 0.5, "unit": "m",
                        "explain": f"d = v² ÷ (2a) = {fmt(cruise ** 2)} ÷ {fmt(2 * brake)} = {fmt(d)} m. Set the brakes for {fmt(d)} m."}}

def cruise(target, title, briefing):
    kmh = target * 3.6
    assert clean(kmh)
    return {"kind": "cruiseConvert", "track": "practice-straight", "title": title, "briefing": briefing, "goal": f"Travel at exactly {fmt(target)} m/s",
            "target": target, "tolerance": 0.5, "choiceRange": [10, 300], "assist": 1, "timeLimit": 40}

def mesa(title, briefing):
    return {"kind": "airtime", "track": "red-rock-2", "title": title, "briefing": briefing, "goal": "Clear both mesa gaps", "startZone": "mesa-tops",
            "startSpeed": 70, "cruise": 70, "assist": 0.6, "jumps": 2, "graph": "flights", "timeLimit": 30}

def gap(title, briefing):
    return {"kind": "clearTheGap", "track": "red-rock-2", "title": title, "briefing": briefing, "goal": "Clear the 40 m gap", "startZone": "mesa-tops",
            "choiceRange": [50, 80], "bonusBelow": 64, "assist": 1, "graph": "flights", "timeLimit": 20}

def glide(title, briefing):
    return {"kind": "glide", "track": "jade-ruins-2", "title": title, "briefing": briefing, "goal": "Glide down and land", "startZone": "spiral-top",
            "startSpeed": 60, "cruise": 80, "assist": 0.5, "graph": "height", "timeLimit": 30}

def rings(title, briefing):
    return {"kind": "rings", "track": "jade-ruins-2", "title": title, "briefing": briefing, "goal": "Fly through a ring", "startZone": "spiral-top",
            "startSpeed": 60, "cruise": 80, "assist": 0.6, "target": 1, "timeLimit": 30}

def circle(title, briefing):
    return {"kind": "steadyCircle", "track": "practice-circle", "title": title, "briefing": briefing, "goal": "One steady lap", "startSpeed": 40,
            "cruise": 40, "assist": 0.5, "laps": 1, "timeLimit": 60}

def grip(title, briefing):
    return {"kind": "gripSlide", "track": "practice-circle", "title": title, "briefing": briefing, "goal": "One lap: 40 m/s, then 80 m/s", "startSpeed": 40,
            "cruise": 40, "target": 80, "assist": 0.5, "laps": 1, "timeLimit": 60}

def lap(track, title, briefing):
    return {"kind": "lapFractions", "track": track, "title": title, "briefing": briefing, "goal": "Finish one lap", "assist": 0.4, "laps": 1, "timeLimit": 240}

def est(pid, prompt, measure, unit, explain):
    """A prediction locked in before the drive and compared with `measure` afterwards."""
    return {"id": pid, "type": "numeric", "prompt": prompt, "unit": unit, "measure": measure, "explain": explain}

# ---------------------------------------------------------------- lessons, races, worlds
def card(title, body, formula=None, example=None, fact=None, label=None):
    c = {"title": title, "body": body}
    for k, v in (("formula", formula), ("example", example), ("fact", fact), ("label", label)):
        if v: c[k] = v
    for b in body: assert len(b) > 20, f"thin card text: {b}"
    return c

def lesson(nid, title, concept, cards, activity, questions, predict=None, importance=None):
    a = copy.deepcopy(activity)
    if predict: a["predict"] = predict
    choose = a["kind"] in ("cruiseConvert", "clearTheGap", "stopInBox", "timedRun")
    assert choose or "predict" in a, f"{nid}: needs a prediction or a number to work out"
    assert 3 <= len(questions) <= 5 and 1 <= len(cards) <= 3
    l = {"concept": concept, "cards": cards, "activity": a, "check": [build_question(f"{nid}-{k + 1}", q) for k, q in enumerate(questions)]}
    if importance: l["importance"] = importance
    return {"id": nid, "kind": "lesson", "title": title, "lesson": l}

def race(nid, title, track, briefing):
    return {"id": nid, "kind": "race", "title": title, "race": {"track": track, "laps": 1, "briefing": briefing}}

def world(wid, subject, title, subtitle, color, units, free=False):
    return {"id": wid, "subject": subject, "title": title, "subtitle": subtitle, "color": color, "free": free,
            "units": [{"id": uid, "title": ut, "nodes": nodes} for (uid, ut, nodes) in units]}
