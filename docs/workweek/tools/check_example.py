"""Check the handoff schemas and synthetic bundle without building the game."""
import argparse
from itertools import combinations
import json
from math import cos, isclose, isfinite, radians, sin
from pathlib import Path
import struct
import sys
import unicodedata

from jsonschema import Draft202012Validator, FormatChecker


WORKWEEK = Path(__file__).resolve().parents[1]
SCHEMAS = WORKWEEK / "schemas"
PLAN_SCHEMA = WORKWEEK.parent / "floorplan-spec" / "9to5-floorplan.v1.schema.json"
DAYS = ("mon", "tue", "wed", "thu", "fri")
ROLE_SCHEMAS = {
    "floorplan": PLAN_SCHEMA,
    "furnishingBank": "furnishing-bank",
    "furnishingLayout": "furnishing-layout",
    "peopleBank": "people-bank",
    "dialogueBank": "dialogue-bank",
    "triviaBank": "trivia-bank",
    "taskBank": "task-bank",
    "scheduleBank": "schedule-bank",
    "playerSchedule": "player-schedule-setup",
    "rules": "gameplay-rules",
}
PUZZLE_SCHEMAS = {"sudoku-4x4": "sudoku-puzzles-bank", "sudoku-6x6": "sudoku-puzzles-bank"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    def unique_object(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, f"{path}: duplicate key {key}")
            result[key] = value
        return result

    def invalid_constant(value):
        raise ValueError(f"{path}: non-JSON value {value}")

    return json.loads(path.read_text(), object_pairs_hook=unique_object,
                      parse_constant=invalid_constant)


def validate(row, schema, label):
    errors = list(Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(row))
    if errors:
        raise ValueError("\n".join(f"{label}{e.json_path[1:]}: {e.message}" for e in errors))


def index(rows, label, key="id"):
    result = {}
    for row in rows:
        ref = row[key]
        require(ref not in result, f"{label}: duplicate {key} {ref}")
        result[ref] = row
    return result


def lookup(rows, key, label):
    require(key in rows, f"{label}: missing or incompatible reference {key}")
    return rows[key]


def minute(time):
    hours, minutes = map(int, time.split(":"))
    return 60 * hours + minutes


def weekly(array, label):
    entries = index(array, label, "day")
    require(set(entries) == set(DAYS), f"{label}: requires all five weekdays")
    return entries


def work_time(time, allow_end=False):
    at = minute(time)
    return 540 <= at < 1020 or allow_end and at == 1020


def deadline_after(deadline, day, time, label):
    start = (DAYS.index(day), minute(time))
    end = (DAYS.index(deadline["day"]), minute(deadline["at"]))
    require(work_time(deadline["at"], True) and start < end, f"{label}: invalid deadline")


def normalize(value):
    cleaned = unicodedata.normalize("NFKC", value).casefold()
    return " ".join(cleaned.split()).rstrip(".!?,;:").rstrip()


def on_segment(point, start, end):
    (x, y), (ax, ay), (bx, by) = point, start, end
    if isclose(ax, bx) and isclose(ay, by):
        return isclose(x, ax, abs_tol=1e-8) and isclose(y, ay, abs_tol=1e-8)
    if not isclose((x - ax) * (by - ay), (y - ay) * (bx - ax), abs_tol=1e-8):
        return False
    return (min(ax, bx) - 1e-8 <= x <= max(ax, bx) + 1e-8
            and min(ay, by) - 1e-8 <= y <= max(ay, by) + 1e-8)


def inside(point, polygon, include_boundary=False):
    x, y = point
    hits = 0
    for (ax, ay), (bx, by) in zip(polygon, polygon[1:] + polygon[:1]):
        if on_segment(point, (ax, ay), (bx, by)):
            return include_boundary
        if (ay > y) != (by > y) and x < ax + (y - ay) * (bx - ax) / (by - ay):
            hits += 1
    return hits % 2 == 1


def offset_position(at, offset, yaw, scale=1):
    x, y = at
    dx, dy = offset
    angle = radians(yaw)
    return (x + scale * (dx * cos(angle) - dy * sin(angle)),
            y + scale * (dx * sin(angle) + dy * cos(angle)))


def resolve_placement(row, furniture, room):
    if "atPct" in row:
        at = []
        for pct, axis in zip(row["atPct"], zip(*room)):
            low, high = min(axis), max(axis)
            at.append(low + (high - low) * pct / 100)
    else:
        at = row["at"]
    scale = row.get("scale", 1)
    require(isfinite(scale), f"{row['id']}: scale must be finite")
    result = {**row, "at": at}
    if "interactionAt" not in result and "interactionOffsetM" in furniture:
        result["interactionAt"] = offset_position(
            at, furniture["interactionOffsetM"], row["yawDeg"], scale)
    return result


def footprint(placement, furniture):
    width, depth = furniture["sizeM"]
    return [offset_position(placement["at"], corner, placement["yawDeg"], placement.get("scale", 1))
            for corner in [(-width/2, -depth/2), (width/2, -depth/2),
                           (width/2, depth/2), (-width/2, depth/2)]]


def segments_intersect(a, b, c, d):
    def side(p, q, point):
        return (q[0] - p[0]) * (point[1] - p[1]) - (q[1] - p[1]) * (point[0] - p[0])

    return (any(on_segment(point, a, b) for point in (c, d))
            or any(on_segment(point, c, d) for point in (a, b))
            or (side(a, b, c) * side(a, b, d) < 0 and side(c, d, a) * side(c, d, b) < 0))


def footprint_fits(footprint_polygon, room):
    if not all(inside(point, room) for point in footprint_polygon):
        return False
    return not any(segments_intersect(a, b, c, d)
                   for a, b in zip(footprint_polygon, footprint_polygon[1:] + footprint_polygon[:1])
                   for c, d in zip(room, room[1:] + room[:1]))


def overlap(left, right):
    """Strict separating-axis test for the two rectangular fixture footprints."""
    axes = []
    for polygon in (left, right):
        for (ax, ay), (bx, by) in zip(polygon[:2], polygon[1:3]):
            axes.append((ay - by, bx - ax))
    for nx, ny in axes:
        first = [x * nx + y * ny for x, y in left]
        second = [x * nx + y * ny for x, y in right]
        if min(max(first), max(second)) - max(min(first), min(second)) <= 1e-8:
            return False
    return True


def verify_floor_and_setup(bundle, setup):
    plan = bundle["floorplan"]
    layout = bundle["furnishingLayout"]
    require(setup["buildingId"] == plan["building"].get("id") == layout["buildingId"],
            "setup, plan and layout building IDs differ")
    floors = index(plan["floors"], "floors")
    rooms = {}
    entrances = {}
    graph = {}
    for floor_id, floor in floors.items():
        walls = index(floor["walls"], f"{floor_id} walls")
        local = index(floor["spaces"], f"{floor_id} spaces")
        for id_, row in local.items():
            rooms[floor_id, id_] = row
            if not row.get("restricted"):
                graph[floor_id, id_] = set()
        for id_, connection in index(floor["connections"], f"{floor_id} connections").items():
            entrances[floor_id, id_] = connection
            labels = [key for key in connection["connects"] if key != "outside"]
            for key in labels:
                room = lookup(local, key, id_)
                require(inside(connection["at"], room["polygon"], True), f"{id_}: misses space {key}")
            if connection["kind"] != "opening":
                require(any(on_segment(connection["at"], a, b) for wall in walls.values()
                            for a, b in zip(wall["points"], wall["points"][1:])),
                        f"{id_}: door point is off the wall")
            links = [(floor_id, key) for key in labels]
            if len(links) == 2 and all(key in graph for key in links):
                first, second = links
                graph[first].add(second)
                graph[second].add(first)
    for connector in plan.get("connectors", []):
        links = []
        for stop in connector["stops"]:
            candidate = [(sid, rid) for (sid, rid), room in rooms.items()
                         if sid == stop["floor"] and (sid, rid) in graph
                         and inside(stop["at"], room["polygon"])]
            require(len(candidate) == 1, f"{connector['id']}: stop needs one unrestricted room")
            links.append(candidate[0])
        for first, second in combinations(links, 2):
            graph[first].add(second)
            graph[second].add(first)

    def verify_location(row, label, point=None):
        key = (row["floorId"], row["spaceId"])
        lookup(graph, key, label)
        if point is not None:
            require(inside(point, rooms[key]["polygon"]), f"{label}: point outside owning space")
        return key

    furnishing = index(bundle["furnishingBank"]["definitions"], "furnishing definitions")
    placements = index(layout["placements"], "placements")
    people = index(setup["coworkerPlacements"], "coworker placements")
    solids = []
    approaches = []
    starts = set()
    targets = set()
    seen_kinds = set()
    for id_, placement in placements.items():
        definition = lookup(furnishing, placement["furnishingId"], id_)
        key = verify_location(placement, id_)
        room = rooms[key]["polygon"]
        row = resolve_placement(placement, definition, room)
        verify_location(row, id_, row["at"])
        polygon = footprint(row, definition)
        require(footprint_fits(polygon, room), f"{id_}: footprint outside space")
        kind = definition["kind"]
        seen_kinds.add(kind)
        if definition["solid"]:
            solids.append((id_, key[0], polygon))
        if "interactionAt" in row:
            verify_location(row, id_, row["interactionAt"])
            approaches.append((id_, key[0], row["interactionAt"]))
            targets.add(key)
        require(kind in {"seat", "decor", "furniture"} or "interactionAt" in row,
                f"{id_}: interactive furnishing requires an approach")
        if row.get("canStart"):
            require(kind == "workstation" and "interactionAt" in row, f"{id_}: invalid starts flag")
            require(rooms[key].get("type") == "office", f"{id_}: startup workstation needs an office")
            starts.add(key)
    require(starts, "bundle needs an office start")

    for id_, row in people.items():
        key = verify_location(row, id_, row["at"])
        targets.add(key)
        approaches.append((id_, key[0], row["at"]))
    for (id_, floor, shape), (other, other_floor, other_shape) in combinations(solids, 2):
        require(floor != other_floor or not overlap(shape, other_shape), f"{id_}: overlaps {other}")
    for id_, floor, point in approaches:
        for solid, solid_floor, polygon in solids:
            require(floor != solid_floor or not inside(point, polygon, True),
                    f"{id_}: approach blocked by {solid}")
    room_bindings = index(setup["roomBindings"], "room bindings", "key")
    for id_, row in room_bindings.items():
        key = verify_location(row, id_)
        targets.add(key)
        doorway = lookup(entrances, (key[0], row["entranceConnectionId"]), id_)
        require(key[1] in doorway["connects"], f"{id_}: entrance does not touch its room")

    for start in starts:
        reached = {start}
        todo = [start]
        while todo:
            adjacent = graph[todo.pop()] - reached
            reached.update(adjacent)
            todo.extend(adjacent)
        require(targets <= reached, f"{start}: disconnected from {sorted(targets - reached)}")
    return furnishing, placements, people, room_bindings


def sudoku_units(size):
    """Rows, columns and boxes: 4x4 has 2x2 boxes, 6x6 has 2-row by 3-column boxes."""
    box_cols = 2 if size == 4 else 3
    rows = [[(r, c) for c in range(size)] for r in range(size)]
    columns = [[(r, c) for r in range(size)] for c in range(size)]
    boxes = [[(r, c) for r in range(row, row + 2) for c in range(col, col + box_cols)]
             for row in range(0, size, 2) for col in range(0, size, box_cols)]
    return rows + columns + boxes


def verify_sudoku(puzzle):
    """Verify the supplied reference and reject puzzles with another solution."""
    givens, solution = puzzle["givens"], puzzle["solution"]
    size = len(solution)
    require(size in (4, 6), f"{puzzle['id']}: Sudoku must be 4x4 or 6x6")
    units = sudoku_units(size)
    symbols = set(range(1, size + 1))
    label = puzzle["id"]
    require(all({solution[r][c] for r, c in unit} == symbols for unit in units),
            f"{label}: invalid Sudoku reference solution")
    require(all(givens[r][c] in (0, solution[r][c]) for r in range(size) for c in range(size)),
            f"{label}: a given differs from the reference solution")
    grid = [row[:] for row in givens]
    peers = {(r, c): set().union(*(unit for unit in units if (r, c) in unit)) - {(r, c)}
             for r in range(size) for c in range(size)}

    def count():
        choices = [(symbols - {grid[pr][pc] for pr, pc in peers[r, c]}, r, c)
                   for r in range(size) for c in range(size) if grid[r][c] == 0]
        if not choices:
            return 1
        values, r, c = min(choices, key=lambda entry: len(entry[0]))
        total = 0
        for value in sorted(values):
            grid[r][c] = value
            total += count()
            grid[r][c] = 0
            if total >= 2:
                break
        return total

    require(count() == 1, f"{label}: Sudoku must have exactly one solution")


def verify_banks(bundle, setup, puzzles, furnishing, placements, coworkers):
    people_bank = bundle["peopleBank"]
    personalities = index(people_bank["personalities"], "personalities")
    people = index(people_bank["people"], "people")
    for person in people.values():
        lookup(personalities, person["personalityId"], person["id"])

    dialogue = bundle["dialogueBank"]
    pools = index(dialogue["linePools"], "line pools")
    prompts = index(dialogue["prompts"], "conversation prompts")
    for pool in pools.values():
        lookup(personalities, pool["personalityId"], pool["id"])
        index(pool["lines"], pool["id"])
    for prompt in prompts.values():
        id_ = prompt["id"]
        lookup(personalities, prompt["personalityId"], id_)
        pool = lookup(pools, prompt["followUpPoolId"], id_)
        require(pool["use"] == "follow-up" and pool["personalityId"] == prompt["personalityId"],
                f"{id_}: wrong follow-up pool")
        index(prompt["choices"], id_)
        scores = [choice["reputationDelta"] for choice in prompt["choices"]]
        require(min(scores) < 0 < max(scores), f"{id_}: needs both Reputation directions")

    trivia = bundle["triviaBank"]
    taxonomy = {cat["id"]: index(cat["subcategories"], cat["id"])
                for cat in index(trivia["categories"], "categories").values()}
    questions = index(trivia["questions"], "questions")
    for question in questions.values():
        id_ = question["id"]
        lookup(lookup(taxonomy, question["categoryId"], id_), question["subcategoryId"], id_)
        choices = index(question["choices"], id_)
        lookup(choices, question["correctChoiceId"], id_)
        require(len({normalize(choice["text"]) for choice in choices.values()}) == 5,
                f"{id_}: duplicate answer text")

    for bank in puzzles.values():
        for puzzle in bank.values():
            verify_sudoku(puzzle)

    person_bindings = index(setup["personBindings"], "person bindings", "key")
    for binding in person_bindings.values():
        lookup(coworkers, binding["coworkerId"], binding["key"])
    pickup_bindings = index(setup["objectBindings"], "object bindings", "key")
    for binding in pickup_bindings.values():
        placement = lookup(placements, binding["placementId"], binding["key"])
        require(furnishing[placement["furnishingId"]]["kind"] == "pickup",
                f"{binding['key']}: object is not a pickup")

    tasks = index(bundle["taskBank"]["tasks"], "tasks")
    for id_, task in tasks.items():
        reward = task["reward"]
        require(reward["ppMin"] <= reward["ppMax"], f"{id_}: inverted PP range")
        activity = task["activity"]
        kind = activity["type"]
        if kind == "talk":
            lookup(person_bindings, activity["personKey"], id_)
        elif kind == "fetch":
            lookup(pickup_bindings, activity["pickupKey"], id_)
            lookup(person_bindings, activity["recipientKey"], id_)
        else:
            selection = activity["selection"]
            bank = questions if kind == "trivia" else lookup(puzzles, activity["gameType"], id_)
            if selection["mode"] == "fixed":
                for selected in selection["questionIds" if kind == "trivia" else "puzzleIds"]:
                    lookup(bank, selected, id_)
            else:
                filters = {key: value for key, value in selection.items()
                           if key in {"categoryId", "subcategoryId", "difficulty"}}
                eligible = [row for row in bank.values() if all(row.get(k) == v for k, v in filters.items())]
                require(len(eligible) >= selection["count"], f"{id_}: insufficient eligible content")

    for id_, row in coworkers.items():
        personality = lookup(people, row["personId"], id_)["personalityId"]
        pool = lookup(pools, row["ambientPoolId"], id_)
        require(pool["use"] == "ambient" and pool["personalityId"] == personality,
                f"{id_}: wrong ambient pool")
        for day, entry in weekly(row["days"], id_).items():
            offer = entry.get("offer")
            if not offer:
                continue
            bounds = offer.get("reputation", {})
            require(bounds.get("min", 0) <= bounds.get("max", 100), f"{id_}/{day}: inverted gate")
            if offer["type"] == "task":
                lookup(tasks, offer["taskId"], id_)
                deadline_after(offer["deadline"], day, "09:00", id_)
            else:
                require(any(row["personalityId"] == personality for row in prompts.values()),
                        f"{id_}/{day}: personality has no prompts")
    return tasks


def verify_schedule(bundle, tasks, rooms):
    templates = bundle["scheduleBank"]
    emails = index(templates["emails"], "email templates")
    meetings = index(templates["meetings"], "meeting templates")
    for id_, template in meetings.items():
        for task_id in template["taskIds"]:
            task = lookup(tasks, task_id, id_)
            require(task["activity"]["type"] in {"trivia", "minigame"},
                    f"{id_}: task does not run in the frozen meeting UI")
    days = weekly(bundle["playerSchedule"]["days"], "player schedule")
    occurrences = []
    for day, entry in days.items():
        candidates = index(entry["meetingCandidates"], day)
        occurrences.extend(candidates.values())
        for id_, row in candidates.items():
            lookup(meetings, row["meetingId"], id_)
            lookup(rooms, row["roomKey"], id_)
            require(work_time(row["start"]) and row["start"] < row["end"] <= "16:30",
                    f"{id_}: invalid meeting window")
        count = entry["meetingsToSelect"]
        require(count <= len(candidates), f"{day}: meeting count exceeds pool")
        slots = sorted((row["start"], row["end"]) for row in candidates.values())
        require(any(all(first[1] <= second[0] for first, second in zip(group, group[1:]))
                    for group in combinations(slots, count)),
                f"{day}: no nonoverlapping selection")
        for row in entry["emails"]:
            id_ = row["id"]
            occurrences.append(row)
            lookup(emails, row["emailId"], id_)
            require(work_time(row["at"]), f"{id_}: invalid email time")
            if "meetingCandidateId" in row:
                candidate = lookup(candidates, row["meetingCandidateId"], id_)
                require(row["at"] < candidate["start"], f"{id_}: invitation must precede meeting")
            for offer in row.get("offers", []):
                occurrences.append(offer)
                lookup(tasks, offer["taskId"], offer["id"])
                deadline_after(offer["deadline"], day, row["at"], offer["id"])
    index(occurrences, "scheduled occurrences")


def verify_finishes(path, plan, schemas, bank_path=None):
    finishes = read_json(path)
    validate(finishes, schemas["building-finishes.v1"], path.name)
    require(finishes["buildingId"] == plan["building"].get("id"),
            "finishes building ID differs from the floor plan")
    presets = {}
    count = 1
    if "decorationBank" in finishes:  # legacy: the .scnr library names the bank now
        bank_path = path.parent / finishes["decorationBank"]
    if bank_path is not None:
        bank = read_json(bank_path)
        validate(bank, schemas["decoration-bank.v2"], bank_path.name)
        presets = index(bank["presets"], "decoration presets")
        count += 1
    if "defaultPresetId" in finishes:
        lookup(presets, finishes["defaultPresetId"], "default finish")
    spaces = {(floor["id"], space["id"]) for floor in plan["floors"]
              for space in floor["spaces"]}
    assigned = set()
    for room in finishes["roomOverrides"]:
        key = (room["floorId"], room["spaceId"])
        require(key in spaces, f"room finish references an unknown space: {key}")
        require(key not in assigned, f"duplicate room finish override: {key}")
        assigned.add(key)
        if "presetId" in room:
            lookup(presets, room["presetId"], f"room finish {key}")
    return count


def glb_palette_names(path, label):
    with path.open("rb") as stream:
        header = stream.read(20)
        require(len(header) == 20, f"truncated furnishing GLB: {label}")
        magic, version, size, json_size, chunk = struct.unpack("<4sIII4s", header)
        require(magic == b"glTF" and version == 2 and size == path.stat().st_size,
                f"invalid furnishing GLB header or length: {label}")
        require(chunk == b"JSON" and 0 < json_size <= size - 20 and json_size % 4 == 0,
                f"invalid furnishing GLB JSON chunk: {label}")
        document = json.loads(stream.read(json_size))
    variants = document.get("extensions", {}).get("KHR_materials_variants", {}).get("variants", [])
    return set(index(variants, f"{label} material variants", "name"))


def verify_furnishing_assets(bank_path, bank, layout):
    root = bank_path.parent.resolve()
    definitions = index(bank["definitions"], "furnishing definitions")
    paths = {definition["assetPath"] for definition in definitions.values() if "assetPath" in definition}
    palette_names = {}
    for name in sorted(paths):
        path = (root / name).resolve()
        require(path.is_relative_to(root), f"furnishing asset is outside bank directory: {name}")
        require(path.is_file(), f"missing furnishing asset: {name}")
        palette_names[name] = glb_palette_names(path, name)
    for placement in layout["placements"]:
        if "paletteId" not in placement:
            continue
        id_ = placement["id"]
        definition = lookup(definitions, placement["furnishingId"], id_)
        asset = definition.get("assetPath")
        require(asset is not None, f"{id_}: palette requires a furnishing GLB")
        palette = placement["paletteId"]
        require(palette in palette_names[asset], f"{id_}: unknown palette {palette} in {asset}")
    return len(paths)


def check_variant(root, pkg, variant, schemas, puzzles_cache):
    """Checks one variant of a scenario package: its configs against the shared floor spec and library."""
    config = variant["config"]
    setup = read_json(root / config["setup"])
    validate(setup, schemas["setup.v3"], config["setup"])
    lib = pkg["library"]
    names = {
        "floorplan": pkg["floorSpec"],
        "furnishingBank": lib["furnishingBank"],
        "furnishingLayout": config["furnishingLayout"],
        "peopleBank": lib["peopleBank"],
        "dialogueBank": lib["dialogueBank"],
        "triviaBank": lib["triviaBank"],
        "taskBank": lib["taskBank"],
        "scheduleBank": lib["scheduleBank"],
        "playerSchedule": config["playerSchedule"],
        "rules": config["rules"],
    }
    bundle = {}
    for role, schema in ROLE_SCHEMAS.items():
        name = names[role]
        bundle[role] = read_json(root / name)
        version = bundle[role].get("version") if role in {"furnishingBank", "furnishingLayout"} else 1
        key = schema if schema == PLAN_SCHEMA else f"{schema}.v{version}"
        validate(bundle[role], lookup(schemas, key, name), name)
    assets = verify_furnishing_assets(root / names["furnishingBank"],
                                      bundle["furnishingBank"], bundle["furnishingLayout"])
    puzzles = {}
    for entry in lib.get("puzzleBanks", []):
        game_type, filename = entry["gameType"], entry["file"]
        schema = lookup(PUZZLE_SCHEMAS, game_type, filename)
        require(game_type not in puzzles, f"duplicate bank for game type {game_type}")
        bank = read_json(root / filename)
        validate(bank, schemas["puzzle-bank.v1"], filename)
        validate(bank, schemas[f"{schema}.v1"], filename)
        require(bank["gameType"] == game_type, f"{filename}: game type mismatch")
        puzzles[game_type] = index(bank["puzzles"], filename)
    furnishing, placements, people, rooms = verify_floor_and_setup(bundle, setup)
    tasks = verify_banks(bundle, setup, puzzles, furnishing, placements, people)
    verify_schedule(bundle, tasks, rooms)
    count = len(bundle) + len(puzzles) + 1
    if "finishes" in config:
        count += verify_finishes(root / config["finishes"], bundle["floorplan"], schemas,
                                 root / lib["decorationBank"] if "decorationBank" in lib else None)
    return count, assets


def check(path):
    """Checks a .scnr package: the package itself, then every variant."""
    schemas = {file.name.removesuffix(".schema.json"): read_json(file)
               for file in SCHEMAS.glob("*.schema.json")}
    schemas[PLAN_SCHEMA] = read_json(PLAN_SCHEMA)
    for schema in schemas.values():
        Draft202012Validator.check_schema(schema)
    pkg = read_json(path)
    validate(pkg, schemas["scenario.v2"], path.name)
    variants = pkg.get("variants", [])
    require(variants, f"{path.name}: has no variants, so there is nothing to check")
    ids = [v["id"] for v in variants]
    require(len(ids) == len(set(ids)), f"{path.name}: duplicate variant ids")
    total, assets = 1, 0
    for variant in variants:
        count, assets = check_variant(path.parent, pkg, variant, schemas, {})
        total += count
    print(f"PASS: {len(variants)} variants, {total} JSON inputs, {len(schemas)} JSON Schemas, "
          f"{assets} furnishing GLBs, references, unique Sudoku solutions, schedule feasibility, "
          "fixture footprints and space connectivity")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    demo = (WORKWEEK.parent.parent / "content" / "preset" / "full-scenario-test"
            / "full-scenario-test.scnr")
    parser.add_argument("scnr", nargs="?", type=Path, default=demo,
                        help="the .scnr package of the scenario (default: the Full Scenario Test)")
    args = parser.parse_args()
    try:
        check(args.scnr)
    except (ValueError, OSError) as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
