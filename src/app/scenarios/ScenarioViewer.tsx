import type { JSX } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { compileFloorPlan, validateFloorPlanText } from "../../plan";
import type { AppServices } from "../composition-root";
import { downloadBytes } from "../download";
import { AuthoringHelp } from "../plans/AuthoringHelp";
import { FloorSpecPanel } from "../plans/FloorSpecPanel";
import { checkJson } from "../plans/JsonEditor";
import { loadSpecText, saveSpec } from "../plans/spec-store";
import { hrefFor, playHref } from "../router";
import { layoutFiles, type ScenarioSummary } from "./analyze";
import { JsonFile } from "./JsonFile";
import { metaFileOf, newMeta } from "./meta";
import { copyScenario, saveFolder, savedNote, textsOfFolder } from "./store";
import { folderById } from "./useScenarios";
import { makeZip, type ZipEntry } from "./zip";
import type { ScenarioFolder } from "./bundled";
import { newFloorPlanText } from "./template";

type TabId = "setup" | "floorplan" | "library";
type Texts = ReadonlyMap<string, string>;

const TOP_LABEL: Readonly<Record<TabId, string>> = {
  setup: "Setup",
  floorplan: "Floor Spec",
  library: "Library",
};

/**
 * Scenario Viewer and editor: one scenario as a whole, in three tabs (SCR-045). **Setup** holds
 * the `.scnr` package, the variant configs (`cfg/`) and the files that say how the banks are used; **Floor Spec** the
 * floor plan (edit/view, or how to make one from an image); **Library** one sub-tab per bank.
 * Presets are read-only. For the rest the header Save and Discard cover the whole scenario, each
 * tab and sub-tab shows `*` while it has unsaved edits, and each tab has its own Save and Discard.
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
      <Tabs
        items={(["setup", "floorplan", "library"] as const).map((id) => ({
          id,
          label: TOP_LABEL[id],
          dirty: d.dirtyIn(d.groups[id]).length > 0,
          missing: id === "floorplan" && d.floorFile === undefined,
        }))}
        active={tab}
        onPick={setTab}
      />
      {readOnly ? null : (
        <TabScope
          label={TOP_LABEL[tab]}
          dirty={d.dirtyIn(d.groups[tab])}
          onSave={() => {
            void d.save(d.groups[tab]);
          }}
          onDiscard={() => {
            d.discard(d.dirtyIn(d.groups[tab]));
          }}
        />
      )}
      <TabBody tab={tab} d={d} row={row} services={services} readOnly={readOnly} />
    </section>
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
    onChange: d.change,
  };
  return (
    <>
      {tab === "setup" ? (
        <FileTabs
          {...shared}
          files={d.groups.setup}
          empty="This scenario has no setup files."
          addMeta={() => {
            d.change(
              metaFileOf(row.id),
              JSON.stringify(newMeta(row.name, new Date().toISOString().slice(0, 10)), null, 2),
            );
          }}
        />
      ) : null}
      {tab === "floorplan" ? (
        <FloorSpecTab
          services={services}
          file={d.floorFile}
          text={d.floorFile === undefined ? undefined : d.texts.get(d.floorFile)}
          baselineText={d.floorFile === undefined ? undefined : d.baseline.get(d.floorFile)}
          epoch={d.epoch}
          readOnly={readOnly}
          onChange={d.change}
          onAdd={(name) => {
            d.change(name, newFloorPlanText(row.name));
          }}
        />
      ) : null}
      {tab === "library" ? (
        <FileTabs {...shared} files={d.groups.library} empty="This scenario has no banks." />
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
        label="tab"
        dirty={props.dirty.length}
        onSave={props.onSave}
        onDiscard={props.onDiscard}
      />
    </div>
  );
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
  const layout = useMemo(() => layoutFiles(row, folder?.files ?? new Map()), [row, folder]);
  const floorFile = row.source === "saved" ? "floorplan.json" : layout.floorplan;
  const groups: Readonly<Record<TabId, readonly string[]>> = {
    setup: row.source === "saved" ? [] : layout.setup,
    floorplan: floorFile ? [floorFile] : [],
    library: layout.library,
  };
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
      const metaFile = metaFileOf(row.id);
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
    const root = zipRoot(row);
    downloadBytes(`${root}.zip`, makeZip(zipEntries(row, texts, folder)), "application/zip");
    setNote(`Exported ${root}.zip. Unzip it into content/user/ to use it.`);
  };
  const allNames = [...groups.setup, ...groups.floorplan, ...groups.library];
  return {
    baseline,
    texts,
    epoch,
    note,
    groups,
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
  readonly onChange: (name: string, text: string) => void;
  readonly addMeta?: () => void;
}

/** A sub-tab per file, each with the shared JSON editor. */
function FileTabs(props: FilesProps): JSX.Element {
  const [name, setName] = useState(props.files[0] ?? "");
  const current = props.files.includes(name) ? name : (props.files[0] ?? "");
  if (props.files.length === 0) return <p class="muted">{props.empty}</p>;
  const text = props.texts.get(current);
  const metaFile = metaFileOf(props.row.id);
  return (
    <div class="scn-nested">
      <Tabs
        nested
        active={current}
        onPick={setName}
        items={props.files.map((n) => ({
          id: n,
          label: n,
          dirty: props.texts.get(n) !== props.baseline.get(n),
          missing: !props.texts.has(n),
        }))}
      />
      {current === metaFile ? <MetaSummary row={props.row} /> : null}
      {text === undefined && current === metaFile && !props.readOnly ? (
        <p>
          <span class="muted">This scenario has no {metaFile} yet. </span>
          <button type="button" class="ui-button" onClick={props.addMeta}>
            Add {metaFile}
          </button>
        </p>
      ) : (
        <JsonFile
          key={`${current}:${String(props.epoch)}`}
          name={current}
          text={text}
          readOnly={props.readOnly}
          dirty={text !== props.baseline.get(current)}
          onChange={(t) => {
            props.onChange(current, t);
          }}
        />
      )}
    </div>
  );
}

function MetaSummary({ row }: { readonly row: ScenarioSummary }): JSX.Element {
  const m = row.meta;
  return (
    <>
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
      {row.metaProblems.length > 0 ? (
        <ul class="scn-detail__missing">
          {row.metaProblems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

type FloorSub = "edit" | "image";

/** Floor Spec tab: Edit / View (checker, problem list and map) and Create a Floor Plan from Image. */
function FloorSpecTab(props: {
  readonly services: AppServices;
  readonly file: string | undefined;
  readonly text: string | undefined;
  readonly baselineText: string | undefined;
  readonly epoch: number;
  readonly readOnly: boolean;
  readonly onChange: (name: string, text: string) => void;
  readonly onAdd: (name: string) => void;
}): JSX.Element {
  const { file, text } = props;
  const [sub, setSub] = useState<FloorSub>("edit");
  // Decided once per file from its saved text, so a typo while editing never swaps the editor.
  const isSpec = useMemo(
    () => /"format"\s*:\s*"9to5-floorplan"/.test(props.baselineText ?? text ?? ""),
    [file, props.epoch],
  );
  return (
    <div class="scn-floor">
      <Tabs
        nested
        active={sub}
        onPick={setSub}
        items={[
          { id: "edit" as const, label: "Edit / View", dirty: text !== props.baselineText },
          { id: "image" as const, label: "Create a Floor Plan from Image", dirty: false },
        ]}
      />
      <div hidden={sub !== "edit"}>
        {file === undefined || text === undefined ? (
          <p>
            <span class="muted">This scenario has no floor plan yet. </span>
            {props.readOnly ? null : (
              <button
                type="button"
                class="ui-button"
                onClick={() => {
                  props.onAdd(file ?? "floorplan.json");
                }}
              >
                Add a starting floor plan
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
            onChange={(t) => {
              props.onChange(file, t);
            }}
          />
        )}
      </div>
      <div hidden={sub !== "image"}>
        <AuthoringHelp />
      </div>
    </div>
  );
}
