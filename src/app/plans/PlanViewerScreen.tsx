import type { JSX, RefObject } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  compileFloorPlan,
  type PlanFloor,
  formatProblem,
  formatProblemList,
  validateFloorPlanText,
  type FloorPlan,
  type PlanCheck,
  type PlanProblem,
} from "../../plan";
import type { BuildingSpec } from "../../core";
import type { AppServices } from "../composition-root";
import { downloadText } from "../download";
import { hrefFor, playHref } from "../router";
import { deleteSpec, listSavedSpecs, loadSpecText, saveSpec } from "./spec-store";
import { JsonEditor } from "./JsonEditor";
import { StartPicker, type StartRoom } from "./StartPicker";
import { FloorSvg } from "./FloorSvg";
import { floorPoints, placeIndex, viewBoxOf, type ElementPlace } from "./plan-geometry";
import { AuthoringHelp } from "./AuthoringHelp";
import { ScenarioPanel } from "../scenarios/ScenarioPanel";
import "./plans.css";

interface Loaded {
  readonly name: string;
  readonly text: string;
  readonly check: PlanCheck;
}

/**
 * Floorplan spec viewer and verifier (SCR-028): open, paste or reload a spec, edit its JSON, see
 * its problems, save it and test it in Free Play from a chosen room (human feedback 3, 6).
 */
export function PlanViewerScreen(props: {
  readonly services: AppServices;
  readonly buildingId?: string | undefined;
}): JSX.Element {
  const { services, buildingId } = props;
  const [loaded, setLoaded] = useState<Loaded | undefined>();
  const [note, setNote] = useState("");
  const [tab, setTab] = useState<Tab>("scenario");
  const area = useRef<HTMLTextAreaElement>(null);
  const load = (name: string, text: string): void => {
    if (area.current) {
      area.current.value = text;
      area.current.dispatchEvent(new Event("input"));
    }
    setLoaded({ name, text, check: validateFloorPlanText(text) });
    setTab("viewer");
  };
  useEffect(() => {
    if (buildingId === undefined) return;
    void loadSpecText(services.storage, buildingId).then((text) => {
      if (text === undefined) setNote("That building has no saved floorplan spec.");
      else load(buildingId, text);
    });
  }, [buildingId]);
  return (
    <div class="screen fp-screen">
      <p class="screen__lead">
        A <strong>scenario</strong> is a floor plan spec plus the furnishings, people, tasks and
        rules around it. Inspect a scenario in the Scenario tab; the floor spec, its main piece, can
        be checked, edited, saved and tested in the Floor Spec Viewer.
      </p>
      <div class="fp-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            class={`fp-tab${tab === id ? " fp-tab--active" : ""}`}
            onClick={() => {
              setTab(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "scenario" ? (
        <ScenarioPanel storage={services.storage} onOpenFloorSpec={load} />
      ) : null}
      {tab === "howto" ? <AuthoringHelp /> : null}
      {tab === "saved" ? <SavedSpecs services={services} /> : null}
      {/* The viewer stays mounted (hidden) so the JSON box keeps its text across tabs. */}
      <div hidden={tab !== "viewer"}>
        <SpecEditor area={area} onCheck={load} />
        {note ? <p class="muted">{note}</p> : null}
        {loaded ? <Report key={loaded.text} services={services} loaded={loaded} /> : null}
      </div>
    </div>
  );
}

type Tab = "scenario" | "howto" | "saved" | "viewer";
const TABS: readonly (readonly [Tab, string])[] = [
  ["scenario", "Scenario"],
  ["howto", "How to Make a Floor Plan"],
  ["saved", "Saved Specs"],
  ["viewer", "Floor Spec Viewer"],
];

function SavedSpecs({ services }: { services: AppServices }): JSX.Element {
  const [saved, setSaved] = useState<Awaited<ReturnType<typeof listSavedSpecs>>>([]);
  const [confirm, setConfirm] = useState<string | undefined>();
  const refresh = (): void => {
    void listSavedSpecs(services.storage).then(setSaved);
  };
  useEffect(refresh, []);
  if (saved.length === 0) return <p class="muted">No saved specs yet. Save one from the viewer.</p>;
  return (
    <ul class="fp-saved">
      {saved.map((b) => (
        <li key={b.id}>
          <a href={hrefFor("plans", b.id)}>{b.name}</a>{" "}
          <span class="muted">{b.updatedAt.slice(0, 16).replace("T", " ")}</span>{" "}
          <button
            type="button"
            class="ui-button ui-button--small"
            onClick={() => {
              if (confirm !== b.id) {
                setConfirm(b.id);
                return;
              }
              setConfirm(undefined);
              void deleteSpec(services.storage, b.id).then(refresh);
            }}
          >
            {confirm === b.id ? "Click again to delete" : "Delete"}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The spec's JSON: open a file into it, paste, edit, check, clear. Uncontrolled for speed. */
function SpecEditor(props: {
  readonly area: RefObject<HTMLTextAreaElement | null>;
  readonly onCheck: (name: string, text: string) => void;
}): JSX.Element {
  const text = (): string => props.area.current?.value ?? "";
  return (
    <section class="fp-editor">
      <div class="fp-actions">
        <label class="ui-button ui-button--primary">
          Open floorplan spec…
          <input
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (file)
                void file.text().then((t) => {
                  props.onCheck(file.name, t);
                });
            }}
          />
        </label>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            props.onCheck("edited JSON", text());
          }}
        >
          Check JSON
        </button>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            if (props.area.current) {
              props.area.current.value = "";
              props.area.current.dispatchEvent(new Event("input"));
            }
          }}
        >
          Clear
        </button>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            downloadText("floorplan-spec.json", text(), "application/json");
          }}
        >
          Download JSON
        </button>
      </div>
      <JsonEditor area={props.area} />
    </section>
  );
}

/** Zooms to the selected problem's first element when it is on this floor, else the whole floor. */
function viewFor(
  places: ReadonlyMap<string, ElementPlace>,
  selected: PlanProblem | undefined,
  floor: PlanFloor | undefined,
): string {
  if (!floor) return viewBoxOf([], 1);
  const id = selected?.ids[0] ?? "";
  const place = selected
    ? (places.get(`${selected.floorId ?? ""}/${id}`) ?? places.get(id))
    : undefined;
  return place?.floorId === floor.id
    ? viewBoxOf(place.points, 3)
    : viewBoxOf(floorPoints(floor), 1);
}

function Report({ services, loaded }: { services: AppServices; loaded: Loaded }): JSX.Element {
  const { check } = loaded;
  const plan = check.plan;
  const [floorId, setFloorId] = useState(plan?.floors[0]?.id);
  const [selected, setSelected] = useState<PlanProblem | undefined>();
  const places = useMemo(() => (plan ? placeIndex(plan) : new Map<string, ElementPlace>()), [plan]);
  const floor = plan?.floors.find((f) => f.id === floorId) ?? plan?.floors[0];
  const viewBox = viewFor(places, selected, floor);
  const select = (p: PlanProblem): void => {
    setSelected(p);
    const target = p.floorId ?? places.get(p.ids[0] ?? "")?.floorId;
    if (target) setFloorId(target);
  };
  return (
    <section class="fp-report">
      <Summary services={services} loaded={loaded} />
      <div class="fp-body">
        <ProblemList problems={check.problems} selected={selected} onSelect={select} />
        {plan && floor ? (
          <div class="fp-view">
            <div class="fp-floors" role="tablist">
              {plan.floors.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={f.id === floor.id}
                  class={`ui-button${f.id === floor.id ? " ui-button--primary" : ""}`}
                  onClick={() => {
                    setFloorId(f.id);
                    setSelected(undefined);
                  }}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <FloorSvg
              plan={plan}
              floor={floor}
              viewBox={viewBox}
              highlight={new Set(selected?.ids ?? [])}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Summary({ services, loaded }: { services: AppServices; loaded: Loaded }): JSX.Element {
  const { check, name } = loaded;
  const text = formatProblemList(check.problems);
  const [note, setNote] = useState("");
  const compiled = (): BuildingSpec | undefined =>
    check.plan
      ? compileFloorPlan(check.plan, { now: new Date().toISOString(), appVersion: __APP_VERSION__ })
      : undefined;
  const save = async (): Promise<BuildingSpec | undefined> => {
    const spec = compiled();
    if (spec) await saveSpec(services.storage, spec, loaded.text);
    return spec;
  };
  return (
    <div class="fp-summary">
      <p>
        <strong>{check.plan?.building.name ?? name}</strong> · {text.split("\n")[0]}
        {check.playable ? "" : " Fix the errors to save and test."}
      </p>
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
            downloadText("floorplan-problems.txt", text);
          }}
        >
          Download problem list
        </button>
        <button
          type="button"
          class="ui-button ui-button--primary"
          disabled={!check.playable}
          onClick={() => {
            void save().then((spec) => {
              if (spec) setNote(`Saved "${spec.name}". Play it from Play, or reopen it here.`);
            });
          }}
        >
          Save
        </button>
        <span class="muted" aria-live="polite">
          {note}
        </span>
      </div>
      {check.plan && check.playable ? <TestPanel plan={check.plan} save={save} /> : null}
    </div>
  );
}

function TestPanel(props: {
  readonly plan: FloorPlan;
  readonly save: () => Promise<BuildingSpec | undefined>;
}): JSX.Element {
  const [start, setStart] = useState<StartRoom | undefined>();
  return (
    <div class="fp-test">
      <h3>Test in Free Play</h3>
      <StartPicker plan={props.plan} value={start} onChange={setStart} />
      <button
        type="button"
        class="ui-button"
        disabled={!start}
        onClick={() => {
          void props.save().then((spec) => {
            if (spec) location.hash = playHref(spec.id, "free", start);
          });
        }}
      >
        {start ? `Test from ${start.roomId}` : "Pick a start room to test"}
      </button>
      <span class="muted"> Testing also saves the spec.</span>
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
