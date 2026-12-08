"""Merges course files into curriculum.json. Rerunnable: worlds and concepts with the same ids
are replaced. Usage: python3 build.py <curriculum.json> algebra [fundamentals ...]"""
import json, sys, importlib

path, mods = sys.argv[1], sys.argv[2:]
d = json.load(open(path))
order = [s["id"] for s in d["subjects"]]

for m in mods:
    mod = importlib.import_module(m)
    new_ids = {w["id"] for w in mod.WORLDS}
    d["worlds"] = [w for w in d["worlds"] if w["id"] not in new_ids]
    cids = {c[0] for c in mod.CONCEPTS}
    d["concepts"] = [c for c in d["concepts"] if c["id"] not in cids]
    d["concepts"] += [{"id": i, "name": n, "summary": s} for (i, n, s) in mod.CONCEPTS]
    d["worlds"] += mod.WORLDS

# keep each course's worlds together, in the order written (stable sort)
d["worlds"].sort(key=lambda w: order.index(w["subject"]))

# whole-curriculum checks
seen = set()
def add(x):
    assert x not in seen, f"duplicate id {x}"
    seen.add(x)
concept_ids = {c["id"] for c in d["concepts"]}
taught = set()
for w in d["worlds"]:
    add("w:" + w["id"])
    assert w["subject"] in order
    for u in w["units"]:
        add("u:" + u["id"])
        assert u["nodes"][-1]["kind"] == "race", f"{u['id']} must end with a race"
        for n in u["nodes"]:
            add("n:" + n["id"])
            if n["kind"] == "lesson":
                l = n["lesson"]
                assert l["concept"] in concept_ids, f"{n['id']}: unknown concept {l['concept']}"
                taught.add(l["concept"])
                for q in l["check"]: add("q:" + q["id"])
                if "predict" in l["activity"]: add("q:" + l["activity"]["predict"]["id"])
untaught = concept_ids - taught
assert not untaught, f"concepts never taught: {untaught}"

json.dump(d, open(path, "w"), indent=2, ensure_ascii=False)
open(path, "a").write("\n")
for s in d["subjects"]:
    ws = [w for w in d["worlds"] if w["subject"] == s["id"]]
    ls = sum(1 for w in ws for u in w["units"] for n in u["nodes"] if n["kind"] == "lesson")
    print(f"{s['title']:22} {len(ws)} worlds, {ls} lessons")
