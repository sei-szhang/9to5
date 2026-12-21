import type { JSX } from "preact";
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
import { playHref } from "../router";
import { saveSpec } from "./spec-store";
import { JsonEditor } from "./JsonEditor";
import { StartPicker, type StartRoom } from "./StartPicker";
import { FloorSvg } from "./FloorSvg";
import { floorPoints, placeIndex, viewBoxOf, type ElementPlace } from "./plan-geometry";
import "./plans.css";

interface Loaded {
  readonly name: string;
  readonly text: string;
  readonly check: PlanCheck;
}

/**
 * The floor spec of a scenario: its JSON, problem list, map and Free Play test (SCR-028). Edits
 * go back to the viewer through `onChange`; a preset's text cannot be edited.
 */
export function FloorSpecPanel(props: {
  readonly services: AppServices;
  readonly name: string;
  readonly text: string;
  readonly readOnly: boolean;
  /** Buttons next to Validate JSON (the file's own Save and Discard). */
  readonly extra?: JSX.Element | null | undefined;
  readonly onChange: (text: string) => void;
}): JSX.Element {
  const { services, name, text, readOnly } = props;
  const [loaded, setLoaded] = useState<Loaded>(() => ({
    name,
    text,
    check: validateFloorPlanText(text),
  }));
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.value = text;
    el.readOnly = readOnly;
    const onInput = (): void => {
      props.onChange(el.value);
    };
    el.addEventListener("input", onInput);
    return () => {
      el.removeEventListener("input", onInput);
    };
  }, []);
  const check = (): void => {
    const current = area.current?.value ?? text;
    setLoaded({ name, text: current, check: validateFloorPlanText(current) });
  };
  return (
    <div>
      <section class="fp-editor">
        <div class="fp-actions">
          <button type="button" class="ui-button" onClick={check}>
            Validate JSON
          </button>
          {props.extra}
          {readOnly ? <span class="muted">Presets are read-only.</span> : null}
        </div>
        <JsonEditor area={area} label="floorplan spec JSON" />
      </section>
      <Report key={loaded.text} services={services} loaded={loaded} />
    </div>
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
