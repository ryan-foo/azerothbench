"""Check the public tables without requiring a game install or the private logs."""

import csv
import json
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "v2"


def rows(filename):
    with (root / filename).open() as stream:
        return list(csv.DictReader(stream))


def total(table, *names):
    return [sum(int(r[name]) for r in table) for name in names]


def route(row):
    return row["seed"], row["zone"], row["route"]


flat = rows("data/routes.csv")
assert len(flat) == len(set(map(route, flat))) == 520
assert total(flat, "rules", "learned", "recovery") == [400, 438, 457]
changes = Counter((r["learned"], r["recovery"]) for r in flat)
assert (changes["0", "1"], changes["1", "0"]) == (25, 6)
assert sum(r["rules"] == r["learned"] == r["recovery"] == "0" for r in flat) == 51
terrain = rows("data/terrain.csv")
assert sorted(map(route, terrain)) == sorted(map(route, flat))
blocked = {route(r) for r in terrain if not r["path_yards"]}
assert len(blocked) == 194 and total(
    [r for r in flat if route(r) in blocked], "recovery"
) == [146]
traces = json.loads((root / "data/traces.json").read_text())
assert len(traces) == 26 and sum(min(r["points"])[0] <= 3 for r in traces) == 14
assert [
    sum(t["contact"] for t in traces if t["planner"] == p) for p in ["fixed", "tuned"]
] == [5, 4]
assert traces[8]["points"][561] == [0.622, 6.75] and not traces[8]["contact"]
assert traces[0]["points"][442] == traces[8]["points"][561]
assert traces[0]["contact"] and len(traces[0]["points"]) == 555
practice = rows("data/practice.csv")
assert len(practice) == 33 and [
    sum(bool(r[key]) for r in practice) for key in ["fixed_ticks", "tuned_ticks"]
] == [25, 33]
memory = rows("data/memory.csv")
assert len(memory) == 60 and total(memory, "without_route", "with_route") == [20, 60]
assert all(r["demonstration"] != r["start"] for r in memory)
nav = rows("data/navigation.csv")
assert len(nav) == 60 and Counter(r["task"] for r in nav if int(r["reached"])) == {
    "Direct": 14,
    "Detour": 13,
    "Climb": 10,
    "Descend": 15,
}
combat = rows("data/combat.csv")
assert len(combat) == 160
for program, minutes in [("mission", 53), ("gpt-6.1-sol", 37.5)]:
    elapsed = sum(int(r["ms"]) for r in combat if r["program"] == program)
    assert abs(elapsed / 60_000 - minutes) < 0.25
for name, wins, taps in [
    ("mission", 40, 3738),
    ("gpt-6.1-sol", 40, 13306),
    ("gpt-6-luna", 4, 279930),
    ("idle", 0, 0),
]:
    runs = [r for r in combat if r["program"] == name]
    assert len(runs) == 40 and total(runs, "passed", "taps") == [wins, taps]
times = {
    (r["task"], r["case"]): int(r["ms"]) for r in combat if r["program"] == "mission"
}
assert all(
    int(r["ms"]) < times[r["task"], r["case"]]
    for r in combat
    if r["program"] == "gpt-6.1-sol"
)
pixels = rows("trials.csv")
assert len(pixels) == 9 and sum(len(r["requested_keys"]) for r in pixels) == 396
for r in pixels:
    assert (float(r["distance_yards"]) <= 2) == bool(int(r["reached"]))
    keys = list(r["requested_keys"])
    keys[2:4] = {"none": "..", "left": "aa", "right": "dd"}[r["turn"]]
    assert "".join(keys) == r["applied_keys"]
assert sorted(
    (r["attempt"], r["distance_yards"], r["distinct_images"])
    for r in pixels
    if r["turn"] == "right" and r["policy"] == "feedback"
) == [("1", "1.34", "44"), ("2", "8.96", "25")]
assert [r["verdict"] for r in rows("data/purchase.csv")] == [
    "unverified",
    *["timeout"] * 3,
    "unverified",
    "assisted 28.471s",
    "assisted 28.046s",
    "assisted 28.252s",
]
events = rows("data/errand.csv")
assert events[0]["distance_readout"] == "6.3"
windows = [r for r in events if r["event"] == "trainer"]
assert (
    round(float(windows[0]["seconds"])) == 668
    and (windows[0]["copper"], windows[-1]["copper"]) == ("1154", "254")
)
door = rows("data/door-model.csv")
expected = {"rust": 15, "rust-recovery": 14, "lumine-single": 1, "lumine-sequence": 5}
assert len(door) == 60
for name, passes in expected.items():
    group = [r for r in door if r["controller"] == name]
    assert {(r["turn"], r["repeat"]) for r in group} == {
        (turn, rep) for turn in ("left", "right", "none") for rep in "12345"
    }
    assert total(group, "passed") == [passes]
    for r in group:
        distance = float(r["yards"])
        assert 0 <= distance < float("inf") and int(r["passed"]) == (distance <= 2)
    if name == "rust-recovery":
        assert total(group, "recovery_triggers", "applied_overrides") == [14, 0]
        assert all(int(r["applied_overrides"]) == 0 for r in group)
print("Verified the published results.")
