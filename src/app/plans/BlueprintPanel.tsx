import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import {
  compileBlueprint,
  type PlanFloor,
  formatProblem,
  formatProblemList,
  validateBlueprintText,
  type Blueprint,
  type PlanCheck,
  type PlanProblem,
} from "../../plan";
import type { BuildingSpec } from "../../core";
import type { AppServices } from "../composition-root";
import { downloadText } from "../download";
import { testHref } from "../router";
import { saveSpec } from "./spec-store";
import { validateFile, type FileVerdict } from "../worlds/validate-file";
import { StartPicker, type StartRoom } from "./StartPicker";
import { rememberTest, type TestPick } from "./test-return";

export type { TestPick };
import { FloorViewport } from "./FloorViewport";
import {
  boxOf,
  floorPoints,
  floorStats,
  placeIndex,
  type Box,
  type ElementPlace,
  zoomBox,
} from "./plan-geometry";
import { MapLegend, type MapSymbol, MapZoom, off } from "../../ui";
import "./plans.css";

/** What the legend under the floor drawing explains (FloorSvg's shapes). */
const PLAN_SYMBOLS: readonly MapSymbol[] = ["door", "opening", "stop", "start", "block"];

/**
 * The schema check of a blueprint and, once it passes, the geometry check with its problems: the
 * View tab is off while the text is not saved (SCR-1790).
 */
export function blueprintVerdict(name: string, text: string): FileVerdict {
  const schema = validateFile(name, text, "9to5-blueprint");
  if (!schema.ok) return schema;
  const { problems } = validateBlueprintText(text);
  const first = formatProblemList(problems).split("\n")[0] ?? "";
  const ok = !problems.some((p) => p.severity === "error");
  const listed = problems.slice(0, 20).map(formatProblem);
  return { ok, summary: `${schema.summary} ${first}`, problems: listed };
}

/** The check of a blueprint text, or undefined when it is not valid enough to show a map. */
export function viewableCheck(text: string): PlanCheck | undefined {
  const check = validateBlueprintText(text);
  return check.plan ? check : undefined;
}

interface ViewProps {
  readonly name: string;
  readonly text: string;
  /** The floor shown, kept by the caller so it survives a visit to another tab. */
  readonly floorId: string | undefined;
  readonly onFloor: (floorId: string) => void;
  /** A click on the room that is already flashing. */
  readonly onTestRoom: (room: StartRoom) => void;
}

/**
 * The View tab (SCR-100, SCR-740): a floor picker with the floor's counts above the floor map, and
 * the problems to its right with the problem-list buttons above them. Only for a text that parses.
 */
export function BlueprintView(props: ViewProps): JSX.Element {
  const check = useMemo(() => validateBlueprintText(props.text), [props.text]);
  if (!check.plan) {
    return <p class="muted">Fix the JSON in Edit to see the map.</p>;
  }
  return <Report {...props} check={check} plan={check.plan} />;
}

/** Zooms to the selected problem's first element when it is on this floor, else the whole floor. */
function viewFor(
  places: ReadonlyMap<string, ElementPlace>,
  selected: PlanProblem | undefined,
  floor: PlanFloor,
): Box {
  const id = selected?.ids[0] ?? "";
  const place = selected
    ? (places.get(`${selected.floorId ?? ""}/${id}`) ?? places.get(id))
    : undefined;
  return place?.floorId === floor.id ? boxOf(place.points, 3) : boxOf(floorPoints(floor), 1);
}

function Report(props: ViewProps & { check: PlanCheck; plan: Blueprint }): JSX.Element {
  const { check, plan } = props;
  const [selected, setSelected] = useState<PlanProblem | undefined>();
  /** The part of the floor on screen once dragged or zoomed; undefined shows the default. */
  const [box, setBox] = useState<Box | undefined>();
  const [room, setRoom] = useState<string | undefined>();
  const places = useMemo(() => placeIndex(plan), [plan]);
  const floor = plan.floors.find((f) => f.id === props.floorId) ?? plan.floors[0];
  const show = (floorId: string): void => {
    props.onFloor(floorId);
    setBox(undefined);
    setRoom(undefined);
  };
  const select = (p: PlanProblem): void => {
    setSelected(p);
    setBox(undefined);
    const target = p.floorId ?? places.get(p.ids[0] ?? "")?.floorId;
    if (target) show(target);
  };
  if (!floor) return <p class="muted">The blueprint has no floors.</p>;
  const click = (id: string | undefined): void => {
    if (check.playable && id !== undefined && id === room)
      props.onTestRoom({ floorId: floor.id, roomId: id });
    else setRoom(id);
  };
  const flashed = floor.spaces.find((s) => s.id === room);
  return (
    <section class="fp-report">
      <div class="scn-floor__view">
        <div class="fp-view">
          <FloorBar
            plan={plan}
            floor={floor}
            onFloor={(id) => {
              setSelected(undefined);
              show(id);
            }}
          />
          <ZoomedFloor
            plan={plan}
            floor={floor}
            home={viewFor(places, selected, floor)}
            box={box}
            onBox={setBox}
            highlight={new Set(selected?.ids ?? [])}
            flash={room}
            onClick={click}
            reset={box !== undefined || selected !== undefined}
            onReset={() => {
              setBox(undefined);
              setSelected(undefined);
            }}
          />
          <MapLegend symbols={PLAN_SYMBOLS} />
          <div class="fp-actions">
            <span class="muted" aria-live="polite">
              {flashed
                ? `${flashed.id} · ${flashed.label}${check.playable ? ": click it again to test from there." : ""}`
                : "Drag to move, scroll or pinch to zoom, click a room."}
            </span>
          </div>
        </div>
        <div class="scn-floor__problems">
          <Summary check={check} name={props.name} />
          <ProblemList problems={check.problems} selected={selected} onSelect={select} />
        </div>
      </div>
    </section>
  );
}

/** The closest the slider zooms, as a multiple of the whole floor. */
const MAX_ZOOM = 8;

/** The floor drawing with its zoom slider and reset button (SCR-1770). */
function ZoomedFloor(
  props: Parameters<typeof FloorViewport>[0] & {
    readonly reset: boolean;
    readonly onReset: () => void;
  },
): JSX.Element {
  const whole = boxOf(floorPoints(props.floor), 1);
  const box = props.box ?? props.home;
  const zoomTo = (zoom: number): void => {
    const middle: [number, number] = [box.x + box.w / 2, box.y + box.h / 2];
    props.onBox(zoomBox(box, middle, whole.w / zoom / box.w, 0, whole.w * 2));
  };
  return (
    <div class="fp-zoomed">
      <FloorViewport {...props} />
      <MapZoom
        zoom={whole.w / box.w}
        max={MAX_ZOOM}
        onZoom={zoomTo}
        onReset={props.onReset}
        atReset={!props.reset && "Already showing the whole floor."}
      />
    </div>
  );
}

/** The floor picker with the shown floor's counts beside it. */
function FloorBar(props: {
  readonly plan: Blueprint;
  readonly floor: PlanFloor;
  readonly onFloor: (floorId: string) => void;
}): JSX.Element {
  const { plan, floor } = props;
  return (
    <div class="fp-floorbar">
      <label>
        Floor{" "}
        <select
          class="ui-input"
          value={floor.id}
          onChange={(e) => {
            props.onFloor(e.currentTarget.value);
          }}
        >
          {plan.floors.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
      <span class="muted fp-floorbar__stats">{floorStats(plan, floor)}</span>
    </div>
  );
}

function Summary({ check, name }: { check: PlanCheck; name: string }): JSX.Element {
  const text = formatProblemList(check.problems);
  const [note, setNote] = useState("");
  return (
    <div class="fp-summary">
      <div class="fp-actions">
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            void navigator.clipboard.writeText(text).then(
              () => {
                setNote("Copied.");
              },
              () => {
                setNote("Copy failed; use Download.");
              },
            );
          }}
        >
          Copy problem list
        </button>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            downloadText("blueprint-problems.txt", text);
          }}
        >
          Download problem list
        </button>
        <span class="muted" aria-live="polite">
          {note}
        </span>
      </div>
      <p>
        <strong>{check.plan?.building.name ?? name}</strong> · {text.split("\n")[0]}
        {check.playable ? "" : " Fix the errors in Edit to test it."}
      </p>
    </div>
  );
}

/** The Test tab (SCR-741): pick a start room and Test in Play from it. */
export function BlueprintTest(props: {
  readonly services: AppServices;
  readonly text: string;
  readonly pick: TestPick;
  readonly onPick: (pick: TestPick) => void;
  /** The world the editor has open, to come back to. */
  readonly worldId: string;
}): JSX.Element {
  const { services, pick } = props;
  const check = useMemo(() => validateBlueprintText(props.text), [props.text]);
  const plan = check.plan;
  if (!plan || !check.playable) {
    return <p class="muted">Fix the errors in Edit to test it. View lists them.</p>;
  }
  // A room removed by an edit since it was picked cannot start a test.
  const start = plan.floors.some(
    (f) => f.id === pick.start?.floorId && f.spaces.some((s) => s.id === pick.start?.roomId),
  )
    ? pick.start
    : undefined;
  const test = async (): Promise<void> => {
    const spec: BuildingSpec = compileBlueprint(plan, {
      now: new Date().toISOString(),
      appVersion: __APP_VERSION__,
    });
    await saveSpec(services.storage, spec, props.text);
    if (!start) return;
    rememberTest({ buildingId: spec.id, worldId: props.worldId, pick });
    location.hash = testHref(spec.id, start);
  };
  return (
    <div class="fp-test">
      <h3>Test in Play</h3>
      <p class="muted">Raw blueprint only. Play at the top uses all configs.</p>
      <StartPicker
        plan={plan}
        value={start}
        onChange={(next) => {
          props.onPick({ ...pick, start: next });
        }}
        filter={pick.filter}
        onFilter={(filter) => {
          props.onPick({ ...pick, filter });
        }}
      />
      <button
        type="button"
        class="ui-button ui-button--go"
        {...off(!start && "Pick a start room first.")}
        onClick={() => {
          void test();
        }}
      >
        {start ? `Play from ${start.roomId}` : "Pick a start room to play"}
      </button>
    </div>
  );
}

function ProblemList(props: {
  problems: readonly PlanProblem[];
  selected: PlanProblem | undefined;
  onSelect: (p: PlanProblem) => void;
}): JSX.Element {
  if (props.problems.length === 0) return <p class="fp-problems muted">No problems found.</p>;
  const ordered = [...props.problems].sort((a, b) =>
    a.severity === b.severity ? 0 : a.severity === "error" ? -1 : 1,
  );
  return (
    <ol class="fp-problems">
      {ordered.map((p, i) => (
        <li key={i}>
          <button
            type="button"
            class={`fp-problem fp-problem--${p.severity}${p === props.selected ? " fp-problem--selected" : ""}`}
            onClick={() => {
              props.onSelect(p);
            }}
          >
            {formatProblem(p)}
          </button>
        </li>
      ))}
    </ol>
  );
}
