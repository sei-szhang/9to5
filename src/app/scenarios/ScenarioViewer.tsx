import type { JSX } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import type { AppServices } from "../composition-root";
import { downloadBytes } from "../download";
import { AuthoringHelp } from "../plans/AuthoringHelp";
import { FloorSpecPanel } from "../plans/FloorSpecPanel";
import { loadSpecText } from "../plans/spec-store";
import { hrefFor, playHref } from "../router";
import { ELEMENTS, formatOf, type ElementId, type ScenarioSummary } from "./analyze";
import { META_FILE, newMeta } from "./meta";
import { folderById } from "./useScenarios";
import { makeZip, type ZipEntry } from "./zip";
import type { ScenarioFolder } from "./bundled";

/** The tabs of the viewer: the info tab, then one per scenario element (floor spec first). */
type TabId = "info" | ElementId;

/** Pretty JSON text of every file of a folder, by name. */
function textsOf(folder: ScenarioFolder): Map<string, string> {
  return new Map([...folder.files].map(([n, d]) => [n, JSON.stringify(d, null, 2)] as const));
}

/**
 * Scenario Viewer: one scenario as a whole. A tab per element (Floor Spec, Furnishings, ...), with
 * the parts of an element side by side, and the nested tabs for quizzes and puzzles. Files of a
 * preset are read-only; others can be edited, and Save downloads the whole folder as a zip
 * (human feedback 7, 9; SCR-042).
 */
export function ScenarioViewer(props: {
  readonly services: AppServices;
  readonly row: ScenarioSummary;
}): JSX.Element {
  const { row, services } = props;
  const folder = folderById(row.id);
  const readOnly = row.source === "preset";
  const [texts, setTexts] = useState<ReadonlyMap<string, string>>(() =>
    folder ? textsOf(folder) : new Map(),
  );
  const [edited, setEdited] = useState<ReadonlySet<string>>(new Set());
  const [tab, setTab] = useState<TabId>("floorplan");
  const [note, setNote] = useState("");
  // A plan saved in this browser has no folder: its text comes from storage.
  useEffect(() => {
    if (folder || row.source !== "saved") return;
    void loadSpecText(services.storage, row.id).then((text) => {
      if (text !== undefined) setTexts(new Map([["floorplan.json", text]]));
    });
  }, [row.id]);
  const change = (name: string, text: string): void => {
    setTexts((m) => new Map(m).set(name, text));
    setEdited((s) => new Set(s).add(name));
  };
  const view = useMemo(() => (row.source === "saved" ? savedRow(row, texts) : row), [row, texts]);
  const save = (): void => {
    const root = zipRoot(row);
    downloadBytes(`${root}.zip`, makeZip(zipEntries(row, texts, folder)), "application/zip");
    setNote(`Saved ${root}.zip. Unzip it into content/user/ and refresh to use your edits.`);
  };
  return (
    <section class="scn-viewer">
      <header class="scn-viewer__head">
        <a class="ui-button ui-button--small" href={hrefFor("plans")}>
          ‹ All scenarios
        </a>
        <h2 class="scn-detail__title">{row.name}</h2>
        <span class="scn-actions">
          <a class="ui-button ui-button--primary" href={playHref(row.id, "timed")}>
            Timed Play
          </a>
          <button type="button" class="ui-button" onClick={save}>
            Save scenario (zip)
          </button>
        </span>
      </header>
      <p class="muted" aria-live="polite">
        {readOnly ? "Presets are read-only. " : ""}
        {note}
      </p>
      <div class="fp-tabs" role="tablist">
        {tabsOf(view).map(([id, label, state]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            class={`fp-tab${tab === id ? " fp-tab--active" : ""}${state === "missing" ? " fp-tab--missing" : ""}`}
            onClick={() => {
              setTab(id);
            }}
          >
            {label}
            {state === "missing" ? " –" : ""}
          </button>
        ))}
      </div>
      <TabBody
        key={tab}
        tab={tab}
        row={view}
        texts={texts}
        edited={edited}
        readOnly={readOnly}
        services={services}
        onChange={change}
        onNote={setNote}
      />
    </section>
  );
}

/** The folder name a scenario is saved under. */
function zipRoot(row: ScenarioSummary): string {
  return row.id.replace(/^[^/]+\//, "") || "scenario";
}

/** Every file of the scenario with its edits, plus a `scenario.json` when it had none. */
function zipEntries(
  row: ScenarioSummary,
  texts: ReadonlyMap<string, string>,
  folder: ScenarioFolder | undefined,
): ZipEntry[] {
  const enc = new TextEncoder();
  const root = zipRoot(row);
  const today = new Date().toISOString().slice(0, 10);
  const names = new Set([...texts.keys(), META_FILE]);
  const entries: ZipEntry[] = [...names].map((name) => ({
    path: `${root}/${name}`,
    data: enc.encode(texts.get(name) ?? JSON.stringify(newMeta(row.name, today), null, 2)),
  }));
  for (const [path, data] of folder?.assets ?? []) entries.push({ path: `${root}/${path}`, data });
  return entries;
}

/** A saved browser plan has one file, which is its floor plan. */
function savedRow(row: ScenarioSummary, texts: ReadonlyMap<string, string>): ScenarioSummary {
  const present = texts.has("floorplan.json");
  return {
    ...row,
    elements: {
      ...row.elements,
      floorplan: {
        id: "floorplan",
        present,
        files: [{ name: "floorplan.json", present }],
      },
    },
  };
}

function tabsOf(row: ScenarioSummary): readonly (readonly [TabId, string, "ok" | "missing"])[] {
  const els = ELEMENTS.map(
    (e) =>
      [
        e.id,
        e.id === "floorplan" ? "Floor Spec" : e.label,
        row.elements[e.id].present ? "ok" : "missing",
      ] as const,
  );
  return [["info", "Info", "ok"] as const, ...els];
}

interface BodyProps {
  readonly tab: TabId;
  readonly row: ScenarioSummary;
  readonly texts: ReadonlyMap<string, string>;
  readonly edited: ReadonlySet<string>;
  readonly readOnly: boolean;
  readonly services: AppServices;
  readonly onChange: (name: string, text: string) => void;
  readonly onNote: (text: string) => void;
}

function TabBody(props: BodyProps): JSX.Element {
  const { tab, row, texts } = props;
  if (tab === "info") return <InfoTab {...props} />;
  const el = row.elements[tab];
  if (tab === "floorplan") return <FloorSpecTab {...props} />;
  if (el.files.length === 0) {
    return (
      <p class="muted">This scenario has no {tab === "quizzes" ? "quizzes or puzzles" : tab}.</p>
    );
  }
  if (tab === "quizzes") return <NestedFiles {...props} names={el.files.map((f) => f.name)} />;
  return (
    <div class="scn-panes">
      {el.files.map((f) => (
        <JsonPane
          key={f.name}
          name={f.name}
          text={f.present ? texts.get(f.name) : undefined}
          readOnly={props.readOnly}
          onChange={(t) => {
            props.onChange(f.name, t);
          }}
        />
      ))}
    </div>
  );
}

/** Floor Spec tab: the spec checker and viewer, then how to make a floor plan. */
function FloorSpecTab(props: BodyProps): JSX.Element {
  const { row, texts } = props;
  const file = row.elements.floorplan.files.find((f) => f.present)?.name;
  const text = file === undefined ? undefined : texts.get(file);
  const isSpec = text !== undefined && formatOf(safeParse(text)) === "9to5-floorplan";
  return (
    <div class="scn-floor">
      {file === undefined || text === undefined ? (
        <p class="muted">This scenario has no floor plan yet.</p>
      ) : isSpec ? (
        <FloorSpecPanel
          services={props.services}
          name={file}
          text={text}
          readOnly={props.readOnly}
          onChange={(t) => {
            props.onChange(file, t);
          }}
        />
      ) : (
        <JsonPane name={file} text={text} readOnly onChange={() => undefined} />
      )}
      <details class="scn-howto">
        <summary>How to make a floor plan</summary>
        <AuthoringHelp />
      </details>
    </div>
  );
}

/** Info tab: the metadata file, the setup and any file no element claims. */
function InfoTab(props: BodyProps): JSX.Element {
  const { row, texts } = props;
  const claimed = new Set(ELEMENTS.flatMap((e) => row.elements[e.id].files.map((f) => f.name)));
  const others = row.files.filter((n) => !claimed.has(n) && n !== META_FILE && n !== "setup.json");
  const m = row.meta;
  return (
    <div class="scn-info">
      <dl class="scn-meta">
        {(
          [
            ["Name", m.name],
            ["Description", m.description],
            ["Author", m.author],
            ["Source", m.source],
            ["Created", m.created],
            ["Modified", m.modified],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value === undefined || value === "" ? "–" : value}</dd>
          </div>
        ))}
        <div>
          <dt>Floors</dt>
          <dd>{row.floors ?? "–"}</dd>
        </div>
      </dl>
      {row.source !== "saved" && !texts.has(META_FILE) ? (
        <p>
          <span class="muted">This scenario has no {META_FILE} yet. </span>
          {props.readOnly ? null : (
            <button
              type="button"
              class="ui-button"
              onClick={() => {
                props.onChange(
                  META_FILE,
                  JSON.stringify(newMeta(row.name, new Date().toISOString().slice(0, 10)), null, 2),
                );
              }}
            >
              Add {META_FILE}
            </button>
          )}
        </p>
      ) : null}
      {row.metaProblems.length > 0 ? (
        <ul class="scn-detail__missing">
          {row.metaProblems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
      <div class="scn-panes">
        {[META_FILE, "setup.json"]
          .filter((n) => texts.has(n))
          .map((n) => (
            <JsonPane
              key={n}
              name={n}
              text={texts.get(n)}
              readOnly={props.readOnly}
              onChange={(t) => {
                props.onChange(n, t);
              }}
            />
          ))}
      </div>
      {others.length > 0 ? (
        <>
          <h3>Other files</h3>
          <NestedFiles {...props} names={others} />
        </>
      ) : null}
    </div>
  );
}

/** One nested tab per file (quizzes and puzzles have many JSON files). */
function NestedFiles(props: BodyProps & { readonly names: readonly string[] }): JSX.Element {
  const [name, setName] = useState(props.names[0] ?? "");
  const current = props.names.includes(name) ? name : (props.names[0] ?? "");
  const present = props.texts.has(current);
  return (
    <div class="scn-nested">
      <div class="fp-tabs fp-tabs--nested" role="tablist">
        {props.names.map((n) => (
          <button
            key={n}
            type="button"
            role="tab"
            aria-selected={n === current}
            class={`fp-tab${n === current ? " fp-tab--active" : ""}${props.texts.has(n) ? "" : " fp-tab--missing"}`}
            onClick={() => {
              setName(n);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <JsonPane
        key={current}
        name={current}
        text={present ? props.texts.get(current) : undefined}
        readOnly={props.readOnly}
        onChange={(t) => {
          props.onChange(current, t);
        }}
      />
    </div>
  );
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** One JSON file: its name, whether it parses, and an editable (or read-only) text box. */
export function JsonPane(props: {
  readonly name: string;
  readonly text: string | undefined;
  readonly readOnly: boolean;
  readonly onChange: (text: string) => void;
}): JSX.Element {
  const { name, text } = props;
  const [value, setValue] = useState(text ?? "");
  useEffect(() => {
    setValue(text ?? "");
  }, [text === undefined]);
  const error = useMemo(() => {
    if (text === undefined) return "";
    try {
      JSON.parse(value);
      return "";
    } catch (e) {
      return e instanceof Error ? e.message : "Not valid JSON.";
    }
  }, [value, text]);
  return (
    <div class="scn-pane">
      <div class="scn-pane__head">
        <strong>{name}</strong>
        {text === undefined ? (
          <span class="scn-detail__missing"> (missing)</span>
        ) : error ? (
          <span class="scn-detail__missing"> · {error}</span>
        ) : (
          <span class="muted"> · valid JSON</span>
        )}
      </div>
      {text === undefined ? null : (
        <textarea
          class="scn-pane__text"
          spellcheck={false}
          wrap="off"
          readOnly={props.readOnly}
          aria-label={`${name} JSON`}
          value={value}
          onInput={(e) => {
            setValue(e.currentTarget.value);
            props.onChange(e.currentTarget.value);
          }}
        />
      )}
    </div>
  );
}
