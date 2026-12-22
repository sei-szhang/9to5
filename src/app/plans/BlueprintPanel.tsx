import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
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
import { playHref } from "../router";
import { saveSpec } from "./spec-store";
import { JsonEditor } from "./JsonEditor";
import { validateFile, type FileVerdict } from "../scenarios/validate-file";
import { Verdict } from "../scenarios/Verdict";
import { StartPicker, type StartRoom } from "./StartPicker";
import { FloorSvg } from "./FloorSvg";
import { floorPoints, placeIndex, viewBoxOf, type ElementPlace } from "./plan-geometry";
import "./plans.css";

/**
 * The blueprint's JSON editor with its controls below it (SCR-100): Validate JSON, the file's Save
 * and Discard (`extra`) and the verdict. The box is uncontrolled, so even a large file stays fast;
 * edits go back to the viewer through `onChange`. A preset's text cannot be edited.
 */
export function BlueprintEdit(props: {
  readonly name: string;
  readonly text: string;
  readonly readOnly: boolean;
  readonly extra?: JSX.Element | null | undefined;
  readonly onChange: (text: string) => void;
}): JSX.Element {
  const { name, text, readOnly } = props;
  const area = useRef<HTMLTextAreaElement>(null);
  const [verdict, setVerdict] = useState<FileVerdict | undefined>();
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.value = text;
    el.readOnly = readOnly;
    const onInput = (): void => {
      setVerdict(undefined);
      props.onChange(el.value);
    };
    el.addEventListener("input", onInput);
    return () => {
      el.removeEventListener("input", onInput);
    };
  }, []);
  const validate = (): void => {
    setVerdict(blueprintVerdict(name, area.current?.value ?? text));
  };
  return (
    <section class="fp-editor">
      <JsonEditor area={area} label={`${name} (blueprint JSON)`} />
      <div class="fp-actions">
        <button type="button" class="ui-button" onClick={validate}>
          Validate JSON
        </button>
        {readOnly ? <span class="muted">Built-in scenarios are read-only.</span> : props.extra}
      </div>
      <Verdict verdict={verdict} />
    </section>
  );
}

/** The schema check of a blueprint and, once it passes, the first line of the geometry check. */
function blueprintVerdict(name: string, text: string): FileVerdict {
  const schema = validateFile(name, text, "9to5-blueprint");
  if (!schema.ok) return schema;
  const { problems } = validateBlueprintText(text);
  const first = formatProblemList(problems).split("\n")[0] ?? "";
  const ok = !problems.some((p) => p.severity === "error");
  return { ok, summary: `${schema.summary} ${first}`, problems: [] };
}

/** The check of a blueprint text, or undefined when it is not valid enough to show a map. */
export function viewableCheck(text: string): PlanCheck | undefined {
  const check = validateBlueprintText(text);
  return check.plan ? check : undefined;
}

/**
 * The View tab (SCR-100): the floor map at the top left, the problems to its right with the
 * problem-list buttons above them, and Test in Play at the bottom. Only for a text that parses.
 */
export function BlueprintView(props: {
  readonly services: AppServices;
  readonly name: string;
  readonly text: string;
}): JSX.Element {
  const check = useMemo(() => validateBlueprintText(props.text), [props.text]);
  if (!check.plan) {
    return <p class="muted">Fix the JSON in Edit to see the map.</p>;
  }
  return (
    <Report services={props.services} loaded={{ name: props.name, text: props.text, check }} />
  );
}

interface Loaded {
  readonly name: string;
  readonly text: string;
  readonly check: PlanCheck;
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
      <div class="scn-floor__view">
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
        <div class="scn-floor__problems">
          <Summary loaded={loaded} />
          <ProblemList problems={check.problems} selected={selected} onSelect={select} />
        </div>
      </div>
      {plan && check.playable ? (
        <TestPanel services={services} plan={plan} text={loaded.text} />
      ) : null}
    </section>
  );
}

function Summary({ loaded }: { loaded: Loaded }): JSX.Element {
  const { check, name } = loaded;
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

function TestPanel(props: {
  readonly services: AppServices;
  readonly plan: Blueprint;
  readonly text: string;
}): JSX.Element {
  const { services, plan } = props;
  const [start, setStart] = useState<StartRoom | undefined>();
  const test = async (): Promise<void> => {
    const spec: BuildingSpec = compileBlueprint(plan, {
      now: new Date().toISOString(),
      appVersion: __APP_VERSION__,
    });
    await saveSpec(services.storage, spec, props.text);
    if (start) location.hash = playHref(spec.id, start);
  };
  return (
    <div class="fp-test">
      <h3>Test in Play</h3>
      <StartPicker plan={plan} value={start} onChange={setStart} />
      <button
        type="button"
        class="ui-button ui-button--primary"
        disabled={!start}
        onClick={() => {
          void test();
        }}
      >
        {start ? `Test in Play from ${start.roomId}` : "Pick a start room to test"}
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
