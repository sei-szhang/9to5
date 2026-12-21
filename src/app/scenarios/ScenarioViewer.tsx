import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { compileFloorPlan, validateFloorPlanText } from "../../plan";
import type { AppServices } from "../composition-root";
import { downloadBytes } from "../download";
import { FloorSpecPanel } from "../plans/FloorSpecPanel";
import { checkJson } from "../plans/JsonEditor";
import { loadSpecText, saveSpec } from "../plans/spec-store";
import { hrefFor, playHref } from "../router";
import { navGuard } from "../leave-guard";
import { isPackageFile } from "../../workweek";
import { layoutFiles, type ScenarioSummary } from "./analyze";
import { AiPane } from "./AiPane";
import { peekFormat, tabLabels } from "./formats";
import { checkVersions, type VersionProblem } from "./versions";
import { FileActions, JsonFile } from "./JsonFile";
import { metaFileOf, newMeta } from "./meta";
import { copyScenario, saveFolder, savedNote, textsOfFolder } from "./store";
import { folderById } from "./useScenarios";
import { makeZip, type ZipEntry } from "./zip";
import type { ScenarioFolder } from "./bundled";
import { newFloorPlanText } from "./template";

type TabId = "config" | "floorplan" | "library" | "ai";
type Texts = ReadonlyMap<string, string>;

const TOP_LABEL: Readonly<Record<TabId, string>> = {
  config: "Config",
  floorplan: "Floor Spec",
  library: "Library",
  ai: "Create from AI",
};

/**
 * Scenario Editor: one scenario as a whole, in four tabs (SCR-045, SCR-051). **Config** holds the
 * variant configs (`cfg/`); **Floor Spec** the building (edit/view, or Create from AI); **Library**
 * one sub-tab per bank; **Create from AI** the spec for a whole scenario. The `.scnr` package shows
 * in a box above the section buttons, so it stays visible on every sub-tab, with only its
 * author-style fields editable. Presets are read-only. For the rest the header Save and Discard
 * cover the whole scenario, each tab and sub-tab shows `*` while it has unsaved edits, each section
 * has "Save <section>" and each JSON file its own Save and Discard. Leaving with unsaved edits asks.
 */
export function ScenarioViewer(props: {
  readonly services: AppServices;
  readonly row: ScenarioSummary;
  readonly onSaved?: () => void;
}): JSX.Element {
  const { row, services } = props;
  const readOnly = row.source === "preset";
  const d = useDraft(props);
  const [tab, setTab] = useState<TabId>("floorplan");
  const dirtyAll = d.dirtyIn(d.allNames);
  useLeaveGuard(services, row.name, dirtyAll.length > 0);
  const scope = tab === "ai" ? [] : d.scopeOf(tab);
  return (
    <section class="scn-viewer">
      <ViewerHeader
        row={row}
        d={d}
        readOnly={readOnly}
        services={services}
        onSaved={props.onSaved}
        dirty={dirtyAll}
      />
      <p class="muted" aria-live="polite">
        {readOnly ? "Presets are read-only; copy one to your scenarios to edit it. " : ""}
        {d.note}
      </p>
      <VersionList problems={d.versionProblems} />
      <Tabs
        items={(["floorplan", "config", "library", "ai"] as const).map((id) => ({
          id,
          label: TOP_LABEL[id],
          dirty: id !== "ai" && d.dirtyIn(d.groups[id]).length > 0,
          missing: id === "floorplan" && d.floorFile === undefined,
        }))}
        active={tab}
        onPick={setTab}
      />
      <ScnrBox row={row} d={d} readOnly={readOnly} />
      {readOnly || tab === "ai" ? null : (
        <TabScope
          label={TOP_LABEL[tab]}
          dirty={d.dirtyIn(scope)}
          onSave={() => {
            void d.save(scope);
          }}
          onDiscard={() => {
            d.discard(d.dirtyIn(scope));
          }}
        />
      )}
      <TabBody tab={tab} d={d} row={row} services={services} readOnly={readOnly} />
    </section>
  );
}

/** Asks before the page changes or closes while the scenario has unsaved edits (SCR-051). */
function useLeaveGuard(services: AppServices, name: string, dirty: boolean): void {
  const state = useRef({ dirty, name });
  state.current = { dirty, name };
  useEffect(() => {
    navGuard.set({
      dirty: () => state.current.dirty,
      confirm: () =>
        services.modals.open<boolean>({
          title: "Unsaved changes",
          dismissResult: false,
          render: (close) => (
            <div class="scn-leave">
              <p>
                {state.current.name} has changes that are not saved. If you leave now they are lost.
              </p>
              <span class="scn-actions">
                <button
                  type="button"
                  class="ui-button ui-button--primary"
                  onClick={() => {
                    close(false);
                  }}
                >
                  Stay and keep editing
                </button>
                <button
                  type="button"
                  class="ui-button"
                  onClick={() => {
                    close(true);
                  }}
                >
                  Leave and discard changes
                </button>
              </span>
            </div>
          ),
        }),
    });
    const warn = (event: BeforeUnloadEvent): void => {
      if (state.current.dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      navGuard.set(undefined);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
}

/** Files whose `format` or `version` does not match the current schemas, with how to fix them. */
function VersionList({
  problems,
}: {
  readonly problems: readonly VersionProblem[];
}): JSX.Element | null {
  if (problems.length === 0) return null;
  return (
    <ul class="scn-detail__missing" aria-label="Version problems">
      {problems.map((p) => (
        <li key={p.file}>{p.message}</li>
      ))}
    </ul>
  );
}

/** Fields of the `.scnr` a person may edit; everything else follows from the files. */
const EDITABLE_META = ["name", "description", "author", "source"] as const;

function ScnrFields(props: {
  readonly doc: Record<string, unknown> | undefined;
  readonly readOnly: boolean;
  readonly onEdit: (key: string, value: string) => void;
}): JSX.Element {
  const { doc, readOnly } = props;
  return (
    <>
      {doc ? (
        <div class="scn-scnr__fields">
          {EDITABLE_META.map((key) => (
            <label key={key} class="scn-scnr__field">
              <span>{key.charAt(0).toUpperCase() + key.slice(1)}</span>
              <input
                type="text"
                value={typeof doc[key] === "string" ? doc[key] : ""}
                disabled={readOnly}
                onInput={(e) => {
                  props.onEdit(key, e.currentTarget.value);
                }}
              />
            </label>
          ))}
        </div>
      ) : (
        <p class="scn-detail__missing">
          The .scnr is not valid JSON, so it cannot be shown as fields.
        </p>
      )}
    </>
  );
}

/**
 * The `.scnr` as text, always visible above the section buttons. Name, description, author and
 * source are editable; the file list and variants are read-only here (they change when files do).
 */
function ScnrBox(props: {
  readonly row: ScenarioSummary;
  readonly d: Draft;
  readonly readOnly: boolean;
}): JSX.Element {
  const { row, d, readOnly } = props;
  const file = metaFileOf(row.id);
  const text = d.texts.get(file);
  const doc = useMemo((): Record<string, unknown> | undefined => {
    try {
      const parsed = JSON.parse(text ?? "") as unknown;
      return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : undefined;
    } catch {
      return undefined;
    }
  }, [text]);
  const edit = (key: string, value: string): void => {
    if (doc) d.change(file, JSON.stringify({ ...doc, [key]: value }, null, 2));
  };
  return (
    <details class="scn-scnr" open>
      <summary>
        <strong>{file}</strong>
        {text !== undefined && text !== d.baseline.get(file) ? " *" : ""}
        <span class="muted"> · the scenario package</span>
      </summary>
      {text === undefined ? (
        <p>
          <span class="muted">This scenario has no {file} yet. </span>
          {readOnly ? null : (
            <button
              type="button"
              class="ui-button"
              onClick={() => {
                d.change(
                  file,
                  JSON.stringify(newMeta(row.name, new Date().toISOString().slice(0, 10)), null, 2),
                );
              }}
            >
              Add {file}
            </button>
          )}
        </p>
      ) : (
        <>
          <ScnrFields doc={doc} readOnly={readOnly} onEdit={edit} />
          <textarea
            class="scn-scnr__text"
            readOnly
            rows={8}
            aria-label={`${file} contents`}
            value={text}
          />
        </>
      )}
      {row.metaProblems.length > 0 ? (
        <ul class="scn-detail__missing">
          {row.metaProblems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
    </details>
  );
}

type Draft = ReturnType<typeof useDraft>;

function ViewerHeader(props: {
  readonly row: ScenarioSummary;
  readonly d: Draft;
  readonly readOnly: boolean;
  readonly services: AppServices;
  readonly onSaved: (() => void) | undefined;
  readonly dirty: readonly string[];
}): JSX.Element {
  const { row, d, readOnly, services } = props;
  const dirtyAll = props.dirty;
  return (
    <header class="scn-viewer__head">
      <a class="ui-button ui-button--small" href={hrefFor("plans")}>
        ‹ All scenarios
      </a>
      <h2 class="scn-detail__title">
        {row.name}
        {dirtyAll.length > 0 ? " *" : ""}
      </h2>
      <span class="scn-actions">
        <a class="ui-button ui-button--primary" href={playHref(row.id, "timed")}>
          Timed Play
        </a>
        {readOnly ? (
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              void copyScenario(services.storage, row, d.texts).then((id) => {
                location.hash = hrefFor("plans", id);
                props.onSaved?.();
              });
            }}
          >
            Copy to my scenarios
          </button>
        ) : (
          <ScopeButtons
            label="scenario"
            dirty={dirtyAll.length}
            onSave={() => {
              void d.save(d.allNames);
            }}
            onDiscard={() => {
              d.discard(dirtyAll);
            }}
          />
        )}
        <button type="button" class="ui-button" onClick={d.exportZip}>
          Export zip
        </button>
      </span>
    </header>
  );
}

function TabBody(props: {
  readonly tab: TabId;
  readonly d: Draft;
  readonly row: ScenarioSummary;
  readonly services: AppServices;
  readonly readOnly: boolean;
}): JSX.Element {
  const { tab, d, row, services, readOnly } = props;
  const shared = {
    row,
    texts: d.texts,
    baseline: d.baseline,
    epoch: d.epoch,
    readOnly,
    labels: d.labels,
    problems: d.versionProblems,
    onChange: d.change,
    onSave: (name: string) => {
      void d.save([name]);
    },
    onDiscard: (name: string) => {
      d.discard([name]);
    },
  };
  return (
    <>
      {tab === "config" ? (
        <FileTabs {...shared} files={d.groups.config} empty="This scenario has no configs." />
      ) : null}
      {tab === "floorplan" ? (
        <FloorSpecTab
          services={services}
          file={d.floorFile}
          text={d.floorFile === undefined ? undefined : d.texts.get(d.floorFile)}
          baselineText={d.floorFile === undefined ? undefined : d.baseline.get(d.floorFile)}
          epoch={d.epoch}
          readOnly={readOnly}
          files={d.texts}
          onChange={d.change}
          onSave={shared.onSave}
          onDiscard={shared.onDiscard}
          onAdd={(name) => {
            d.change(name, newFloorPlanText(row.name));
          }}
        />
      ) : null}
      {tab === "library" ? (
        <FileTabs {...shared} files={d.groups.library} empty="This scenario has no banks." />
      ) : null}
      {tab === "ai" ? (
        <AiPane scope={{ kind: "all" }} files={d.texts} what="whole scenario" />
      ) : null}
    </>
  );
}

function TabScope(props: {
  readonly label: string;
  readonly dirty: readonly string[];
  readonly onSave: () => void;
  readonly onDiscard: () => void;
}): JSX.Element {
  return (
    <div class="scn-scope">
      <span class="muted">
        {props.dirty.length > 0
          ? `Unsaved changes in ${props.label}.`
          : `No unsaved changes in ${props.label}.`}
      </span>
      <ScopeButtons
        label={props.label}
        dirty={props.dirty.length}
        onSave={props.onSave}
        onDiscard={props.onDiscard}
      />
    </div>
  );
}

/** Which files each section lists, what its Save covers and the short tab names. */
function useGroups(
  row: ScenarioSummary,
  folder: ScenarioFolder | undefined,
  baseline: Texts,
  texts: Texts,
) {
  const layout = useMemo(() => layoutFiles(row, folder?.files ?? new Map()), [row, folder]);
  const floorFile = row.source === "saved" ? "floorplan.json" : layout.floorplan;
  const groups = {
    // The .scnr is not a sub-tab: it shows in the box above the section buttons.
    config: row.source === "saved" ? [] : layout.setup.filter((n) => !isPackageFile(n)),
    floorplan: floorFile ? [floorFile] : [],
    library: layout.library,
  } as const;
  const metaFile = metaFileOf(row.id);
  /** The files a section's Save covers: its own and the `.scnr` shown above it. */
  const scopeOf = (id: keyof typeof groups): readonly string[] =>
    row.source === "saved" ? groups[id] : [...groups[id], metaFile];
  const labels = useMemo(
    () =>
      tabLabels(
        [...new Set([...groups.config, ...groups.library, ...groups.floorplan])],
        (n) => peekFormat(baseline.get(n) ?? texts.get(n)).format,
      ),
    [baseline, groups.config.join("|"), groups.library.join("|")],
  );
  const versionProblems = useMemo(() => checkVersions(texts), [texts]);
  const allNames = [
    ...new Set([
      ...groups.config,
      ...groups.floorplan,
      ...groups.library,
      ...(row.source === "saved" ? [] : [metaFile]),
    ]),
  ];
  return { groups, floorFile, metaFile, scopeOf, labels, versionProblems, allNames };
}

/**
 * The scenario's texts and their saved baseline: edit, discard and save by file name. A file is
 * dirty while its text differs from the baseline; saving writes it (the connected `content/user/` folder, else this
 * browser) and makes it the new baseline.
 */
function useDraft(props: {
  readonly services: AppServices;
  readonly row: ScenarioSummary;
  readonly onSaved?: (() => void) | undefined;
}) {
  const { row, services } = props;
  const folder = folderById(row.id);
  const [baseline, setBaseline] = useState<Texts>(() =>
    folder ? textsOfFolder(folder) : new Map(),
  );
  const [texts, setTexts] = useState<Texts>(baseline);
  const [epoch, setEpoch] = useState(0);
  const [note, setNote] = useState("");
  useSavedPlan(services, row, folder === undefined, (m) => {
    setBaseline(m);
    setTexts(m);
  });
  const g = useGroups(row, folder, baseline, texts);
  const { groups, floorFile, metaFile, scopeOf, labels, versionProblems, allNames } = g;
  const dirtyIn = (names: readonly string[]): string[] =>
    names.filter((n) => texts.get(n) !== baseline.get(n));
  const change = (name: string, text: string): void => {
    setTexts((m) => new Map(m).set(name, text));
  };
  const discard = (names: readonly string[]): void => {
    setTexts((m) => restored(m, baseline, names));
    setEpoch((e) => e + 1);
    setNote("Discarded unsaved changes.");
  };
  const save = async (names: readonly string[]): Promise<void> => {
    const changed = syntaxChecked(texts, dirtyIn(names));
    if (typeof changed === "string") {
      setNote(changed);
      return;
    }
    if (changed.size === 0) return;
    if (row.source === "saved") {
      const message = await saveBrowserPlan(services, changed.get("floorplan.json") ?? "");
      setNote(message);
      if (!message.startsWith("Saved")) return;
    } else {
      const meta = texts.get(metaFile);
      if (meta !== undefined) changed.set(metaFile, withModified(meta));
      setNote(savedNote(await saveFolder(services.storage, row.id, changed), row.id));
    }
    setTexts((m) => new Map([...m, ...changed]));
    setBaseline((b) => new Map([...b, ...changed]));
    setEpoch((e) => e + 1);
    props.onSaved?.();
  };
  const exportZip = (): void => {
    setNote(exportScenarioZip(row, texts, folder));
  };
  return {
    baseline,
    texts,
    epoch,
    note,
    groups,
    scopeOf,
    labels,
    versionProblems,
    floorFile,
    allNames,
    dirtyIn,
    change,
    discard,
    save,
    exportZip,
  };
}

/** A plan saved in this browser has no folder: its text comes from storage. */
function useSavedPlan(
  services: AppServices,
  row: ScenarioSummary,
  noFolder: boolean,
  onLoaded: (texts: Texts) => void,
): void {
  useEffect(() => {
    if (!noFolder || row.source !== "saved") return;
    void loadSpecText(services.storage, row.id).then((text) => {
      if (text !== undefined) onLoaded(new Map([["floorplan.json", text]]));
    });
  }, [row.id]);
}

/** `texts` with the named files put back to their baseline (removed when they had none). */
function restored(texts: Texts, baseline: Texts, names: readonly string[]): Map<string, string> {
  const next = new Map(texts);
  for (const n of names) {
    const original = baseline.get(n);
    if (original === undefined) next.delete(n);
    else next.set(n, original);
  }
  return next;
}

/** The dirty files' texts, or a message naming the first one that is not valid JSON. */
function syntaxChecked(texts: Texts, names: readonly string[]): Map<string, string> | string {
  const out = new Map<string, string>();
  for (const n of names) {
    const text = texts.get(n);
    if (text === undefined) continue;
    const verdict = checkJson(text);
    if (!verdict.ok) return `Not saved: ${n} is not valid JSON. ${verdict.message}`;
    out.set(n, text);
  }
  return out;
}

/** Saves an edited floor plan kept in this browser (the plan must be playable). */
async function saveBrowserPlan(services: AppServices, text: string): Promise<string> {
  const check = validateFloorPlanText(text);
  if (!check.plan || !check.playable) {
    return "Not saved: fix the floor plan's errors first (Validate JSON lists them).";
  }
  const spec = compileFloorPlan(check.plan, {
    now: new Date().toISOString(),
    appVersion: __APP_VERSION__,
  });
  await saveSpec(services.storage, spec, text);
  return `Saved "${spec.name}" in this browser.`;
}

/** Today as `YYYY-MM-DD`, written into `modified` of a `.scnr` text when it parses. */
function withModified(text: string): string {
  try {
    const doc = JSON.parse(text) as Record<string, unknown>;
    return JSON.stringify({ ...doc, modified: new Date().toISOString().slice(0, 10) }, null, 2);
  } catch {
    return text;
  }
}

function ScopeButtons(props: {
  readonly label: string;
  readonly dirty: number;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
}): JSX.Element {
  return (
    <span class="scn-actions">
      <button
        type="button"
        class="ui-button ui-button--primary"
        disabled={props.dirty === 0}
        onClick={props.onSave}
      >
        Save {props.label}
      </button>
      <button
        type="button"
        class="ui-button"
        disabled={props.dirty === 0}
        onClick={props.onDiscard}
      >
        Discard changes
      </button>
    </span>
  );
}

function Tabs<T extends string>(props: {
  readonly items: readonly {
    readonly id: T;
    readonly label: string;
    readonly dirty: boolean;
    readonly missing?: boolean;
  }[];
  readonly active: T;
  readonly onPick: (id: T) => void;
  readonly nested?: boolean;
}): JSX.Element {
  return (
    <div class={`fp-tabs${props.nested ? " fp-tabs--nested" : ""}`} role="tablist">
      {props.items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={props.active === t.id}
          class={`fp-tab${props.active === t.id ? " fp-tab--active" : ""}${t.missing ? " fp-tab--missing" : ""}`}
          onClick={() => {
            props.onPick(t.id);
          }}
        >
          {t.label}
          {t.dirty ? " *" : ""}
          {t.missing ? " –" : ""}
        </button>
      ))}
    </div>
  );
}

/** Downloads the scenario with its edits as a zip; returns the note to show. */
function exportScenarioZip(
  row: ScenarioSummary,
  texts: Texts,
  folder: ScenarioFolder | undefined,
): string {
  const root = zipRoot(row);
  downloadBytes(`${root}.zip`, makeZip(zipEntries(row, texts, folder)), "application/zip");
  return `Exported ${root}.zip. Unzip it into content/user/ to use it.`;
}

/** The folder name a scenario is saved under. */
function zipRoot(row: ScenarioSummary): string {
  return row.id.replace(/^[^/]+\//, "") || "scenario";
}

/** Every file of the scenario with its edits, plus a `.scnr` when it had none. */
function zipEntries(
  row: ScenarioSummary,
  texts: Texts,
  folder: ScenarioFolder | undefined,
): ZipEntry[] {
  const enc = new TextEncoder();
  const root = zipRoot(row);
  const today = new Date().toISOString().slice(0, 10);
  const names = new Set([...texts.keys(), metaFileOf(row.id)]);
  const entries: ZipEntry[] = [...names].map((name) => ({
    path: `${root}/${name}`,
    data: enc.encode(texts.get(name) ?? JSON.stringify(newMeta(row.name, today), null, 2)),
  }));
  for (const [path, data] of folder?.assets ?? []) entries.push({ path: `${root}/${path}`, data });
  return entries;
}

interface FilesProps {
  readonly files: readonly string[];
  readonly empty: string;
  readonly row: ScenarioSummary;
  readonly texts: Texts;
  readonly baseline: Texts;
  readonly epoch: number;
  readonly readOnly: boolean;
  readonly labels: ReadonlyMap<string, string>;
  readonly problems: readonly VersionProblem[];
  readonly onChange: (name: string, text: string) => void;
  readonly onSave: (name: string) => void;
  readonly onDiscard: (name: string) => void;
}

type FileSub = "edit" | "ai";

/** A sub-tab per file (short names), each with the shared JSON editor and its Create from AI. */
function FileTabs(props: FilesProps): JSX.Element {
  const [name, setName] = useState(props.files[0] ?? "");
  const [sub, setSub] = useState<FileSub>("edit");
  const current = props.files.includes(name) ? name : (props.files[0] ?? "");
  if (props.files.length === 0) return <p class="muted">{props.empty}</p>;
  const text = props.texts.get(current);
  const label = props.labels.get(current) ?? current;
  const dirty = text !== props.baseline.get(current);
  return (
    <div class="scn-nested">
      <Tabs
        nested
        active={current}
        onPick={setName}
        items={props.files.map((n) => ({
          id: n,
          label: props.labels.get(n) ?? n,
          dirty: props.texts.get(n) !== props.baseline.get(n),
          missing: !props.texts.has(n),
        }))}
      />
      <Tabs
        nested
        active={sub}
        onPick={setSub}
        items={[
          { id: "edit" as const, label: "Edit", dirty },
          { id: "ai" as const, label: "Create from AI", dirty: false },
        ]}
      />
      {sub === "edit" ? (
        <JsonFile
          key={`${current}:${String(props.epoch)}`}
          name={current}
          text={text}
          readOnly={props.readOnly}
          dirty={dirty}
          saveLabel={current.split("/").pop() ?? current}
          problem={props.problems.find((p) => p.file === current)?.message}
          onSave={() => {
            props.onSave(current);
          }}
          onDiscard={() => {
            props.onDiscard(current);
          }}
          onChange={(t) => {
            props.onChange(current, t);
          }}
        />
      ) : (
        <AiPane
          scope={{ kind: "file", name: current }}
          files={props.texts}
          what={`${label} file`}
        />
      )}
    </div>
  );
}

function FloorEdit(
  props: Parameters<typeof FloorSpecTab>[0] & {
    readonly dirty: boolean;
    readonly isSpec: boolean;
    readonly actions: JSX.Element | undefined;
  },
): JSX.Element {
  const { file, text, dirty, isSpec, actions } = props;
  return (
    <>
      {file === undefined || text === undefined ? (
        <p>
          <span class="muted">This scenario has no floor spec yet. </span>
          {props.readOnly ? null : (
            <button
              type="button"
              class="ui-button"
              onClick={() => {
                props.onAdd(file ?? "floor-spec.json");
              }}
            >
              Add a starting floor spec
            </button>
          )}
        </p>
      ) : isSpec ? (
        <FloorSpecPanel
          key={`${file}:${String(props.epoch)}`}
          services={props.services}
          name={file}
          text={text}
          readOnly={props.readOnly}
          extra={props.readOnly ? null : actions}
          onChange={(t) => {
            props.onChange(file, t);
          }}
        />
      ) : (
        <JsonFile
          key={`${file}:${String(props.epoch)}`}
          name={file}
          text={text}
          readOnly={props.readOnly}
          dirty={dirty}
          saveLabel={file.split("/").pop() ?? file}
          onSave={() => {
            props.onSave(file);
          }}
          onDiscard={() => {
            props.onDiscard(file);
          }}
          onChange={(t) => {
            props.onChange(file, t);
          }}
        />
      )}
    </>
  );
}

type FloorSub = "edit" | "ai";

/** Floor Spec tab: Edit / View (checker, problem list and map) and Create from AI. */
function FloorSpecTab(props: {
  readonly services: AppServices;
  readonly file: string | undefined;
  readonly text: string | undefined;
  readonly baselineText: string | undefined;
  readonly epoch: number;
  readonly readOnly: boolean;
  readonly files: Texts;
  readonly onChange: (name: string, text: string) => void;
  readonly onSave: (name: string) => void;
  readonly onDiscard: (name: string) => void;
  readonly onAdd: (name: string) => void;
}): JSX.Element {
  const { file, text } = props;
  const [sub, setSub] = useState<FloorSub>("edit");
  // Decided once per file from its saved text, so a typo while editing never swaps the editor.
  const isSpec = useMemo(
    () => /"format"\s*:\s*"9to5-floorplan"/.test(props.baselineText ?? text ?? ""),
    [file, props.epoch],
  );
  const dirty = text !== props.baselineText;
  const actions =
    file === undefined ? undefined : (
      <FileActions
        label={file.split("/").pop() ?? file}
        dirty={dirty}
        onSave={() => {
          props.onSave(file);
        }}
        onDiscard={() => {
          props.onDiscard(file);
        }}
      />
    );
  return (
    <div class="scn-floor">
      <Tabs
        nested
        active={sub}
        onPick={setSub}
        items={[
          { id: "edit" as const, label: "Edit / View", dirty },
          { id: "ai" as const, label: "Create from AI", dirty: false },
        ]}
      />
      <div hidden={sub !== "edit"}>
        <FloorEdit {...props} dirty={dirty} isSpec={isSpec} actions={actions} />
      </div>
      {sub === "ai" ? (
        <AiPane
          scope={{ kind: "file", name: file ?? "floor-spec.json", format: "9to5-floorplan" }}
          files={props.files}
          what="floor spec"
        />
      ) : null}
    </div>
  );
}
