import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import {
  compileFloorPlan,
  type PlanFloor,
  formatProblem,
  formatProblemList,
  validateFloorPlanText,
  type PlanCheck,
  type PlanProblem,
} from "../../plan";
import type { AppServices } from "../composition-root";
import { downloadText } from "../download";
import { playHref } from "../router";
import { FloorSvg } from "./FloorSvg";
import { floorPoints, placeIndex, viewBoxOf, type ElementPlace } from "./plan-geometry";
import { AuthoringHelp } from "./AuthoringHelp";
import "./plans.css";

interface Loaded {
  readonly name: string;
  readonly check: PlanCheck;
}

/** Floorplan spec viewer and verifier (SCR-028): open a spec, see its problems, play. */
export function PlanViewerScreen({ services }: { readonly services: AppServices }): JSX.Element {
  const [loaded, setLoaded] = useState<Loaded | undefined>();
  const [paste, setPaste] = useState("");
  const load = (name: string, text: string): void => {
    setLoaded({ name, check: validateFloorPlanText(text) });
  };
  return (
    <div class="screen fp-screen">
      <p class="screen__lead">
        A <strong>floorplan spec</strong> is a JSON file that describes every floor of a building.
        Open one to check it: 9to5 lists every problem, and you can play it once there are no
        errors.
      </p>
      <AuthoringHelp open={!loaded} />
      <div class="fp-open">
        <label class="ui-button ui-button--primary">
          Open floorplan spec…
          <input
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file)
                void file.text().then((t) => {
                  load(file.name, t);
                });
            }}
          />
        </label>
        <details class="fp-paste">
          <summary>…or paste JSON</summary>
          <textarea
            rows={6}
            value={paste}
            onInput={(e) => {
              setPaste(e.currentTarget.value);
            }}
          />
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              load("pasted JSON", paste);
            }}
          >
            Check pasted JSON
          </button>
        </details>
      </div>
      {loaded ? <Report services={services} loaded={loaded} /> : null}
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
  const play = (mode: "timed" | "free"): void => {
    if (!check.plan) return;
    const spec = compileFloorPlan(check.plan, {
      now: new Date().toISOString(),
      appVersion: __APP_VERSION__,
    });
    void services.storage.saveBuilding(spec).then(() => {
      location.hash = playHref(spec.id, mode);
    });
  };
  return (
    <div class="fp-summary">
      <p>
        <strong>{check.plan?.building.name ?? name}</strong> · {text.split("\n")[0]}
        {check.playable ? "" : " Fix the errors to play."}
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
            play("timed");
          }}
        >
          Play (9to5)
        </button>
        <button
          type="button"
          class="ui-button"
          disabled={!check.playable}
          onClick={() => {
            play("free");
          }}
        >
          Free Play
        </button>
        <span class="muted" aria-live="polite">
          {note}
        </span>
      </div>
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
