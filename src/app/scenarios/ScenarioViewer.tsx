import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { AppServices } from "../composition-root";
import { downloadBytes } from "../download";
import {
  BlueprintTest,
  BlueprintView,
  blueprintVerdict,
  viewableCheck,
  type TestPick,
} from "../plans/BlueprintPanel";
import { playHref } from "../router";
import { navGuard } from "../leave-guard";
import { gameLabel, isPackageFile, SHARED_BANKS } from "../../workweek";
import { layoutFiles, type ScenarioSummary } from "./analyze";
import { AiPane } from "./AiPane";
import { byGame, dependenciesOf, peekFormat, peekGame, PUZZLE_BANK, tabLabels } from "./formats";
import { AvatarEditor } from "./visual/AvatarEditor";
import { PeopleViewer } from "./visual/PeopleViewer";
import { BuiltInPreviewTab, PuzzlePreviewTab } from "./PuzzlePreviewTab";
import { previewersOf, type Previewer } from "./previewers";
import { checkVersions, type VersionProblem } from "./versions";
import { JsonFile } from "./JsonFile";
import { SchemaView } from "./SchemaView";
import { metaFileOf, newMeta } from "./meta";
import { textsOfFolder } from "./store";
import { refreshDraft, saveDraft, type DraftState } from "./draft-ops";
import { AssetsTab } from "./AssetsTab";
import { ImageBankPreview, PictureLayoutPreview } from "./ImagesTab";
import { AudioBankPreview, SoundAiPane } from "./SoundTabs";
import { ScenarioHelpButton } from "./MapHelp";
import { folderById } from "./useScenarios";
import { makeZip, type ZipEntry } from "./zip";
import { withSongs, type ScenarioFolder } from "./bundled";
import { newBlueprintText } from "./template";

type TabId = "manifest" | "blueprint" | "library" | "ai";
type Texts = ReadonlyMap<string, string>;

const TOP_LABEL: Readonly<Record<TabId, string>> = {
  manifest: "Manifest",
  blueprint: "Blueprint",
  library: "Library",
  ai: "Create from AI",
};

/**
 * Scenario Editor: one scenario as a whole, in four tabs (SCR-045, SCR-054). **Manifest** holds the
 * variant elements (`cfg/`); **Blueprint** the building (edit/view/test, or Create from AI); **Library**
 * one sub-tab per bank; **Create from AI** the spec for a whole scenario. The `.scnr` package shows
 * in a box above the section buttons, so it stays visible on every sub-tab, with only its
 * author-style fields editable. Presets are read-only. For the rest the header Save and Discard
 * cover the whole scenario, each tab and sub-tab shows `*` while it has unsaved edits, Manifest and
 * Library have "Save <section>" (the Blueprint is one file) and each JSON file its own Save and
 * Discard. Leaving with unsaved edits asks.
 */
export function ScenarioViewer(props: {
  readonly services: AppServices;
  readonly row: ScenarioSummary;
  readonly onSaved?: () => void;
}): JSX.Element {
  const { row, services } = props;
  const readOnly = row.source === "preset";
  const d = useDraft(props);
  const [tab, setTab] = useState<TabId>("blueprint");
  /** The sub-tab picked in Manifest and in Library, kept here so "Go to" can set it. */
  const [picked, setPicked] = useState<Picked>({});
  const dirtyAll = d.dirtyIn(d.allNames);
  useLeaveGuard(services, row.name, dirtyAll.length > 0);
  const scope = tab === "ai" ? [] : d.scopeOf(tab);
  return (
    <section class="scn-viewer">
      <ViewerHeader row={row} d={d} readOnly={readOnly} services={services} dirty={dirtyAll} />
      <p class="muted" aria-live="polite">
        {readOnly
          ? "Built-in scenarios are read-only; press Copy in the list to get one you can edit. "
          : ""}
        {d.note}
      </p>
      <VersionList problems={d.versionProblems} />
      <BrokenLinks problems={d.refProblems} />
      <ScnrBox row={row} d={d} readOnly={readOnly} />
      <Tabs
        items={(["blueprint", "manifest", "library", "ai"] as const).map((id) => ({
          id,
          label: TOP_LABEL[id],
          section: id === "ai" ? undefined : id,
          dirty: id !== "ai" && d.tabDirty(id),
          missing: id === "blueprint" && d.floorFile === undefined,
          previewer: id === "blueprint" ? previewersOf("9to5-blueprint") : undefined,
        }))}
        active={tab}
        onPick={setTab}
      />
      {readOnly || tab === "ai" || tab === "blueprint" ? null : (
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
      <TabBody
        tab={tab}
        d={d}
        row={row}
        services={services}
        readOnly={readOnly}
        picked={picked}
        onPick={(group, name) => {
          setPicked((p) => ({ ...p, [group]: name }));
        }}
        onGo={(name) => {
          if (name === d.floorFile) {
            setTab("blueprint");
            return;
          }
          const group = d.groups.manifest.includes(name) ? "manifest" : "library";
          setPicked((p) => ({ ...p, [group]: name }));
          setTab(group);
        }}
      />
    </section>
  );
}

/** Asks before the page changes or closes while the scenario has unsaved edits (SCR-054). */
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

/** The broken links that stopped a save (SCR-103), or a save's warnings (SCR-332), one per line. */
function BrokenLinks({ problems }: { readonly problems: readonly string[] }): JSX.Element | null {
  if (problems.length === 0) return null;
  return (
    <ul class="scn-detail__missing" aria-label="Scenario problems">
      {problems.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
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

/** Where a scenario comes from, in the words of the list's filters. */
function kindOf(row: ScenarioSummary): string {
  if (row.source === "user") return "User scenario";
  return row.premade ? "Premade scenario" : "Test scenario";
}

function ViewerHeader(props: {
  readonly row: ScenarioSummary;
  readonly d: Draft;
  readonly readOnly: boolean;
  readonly services: AppServices;
  readonly dirty: readonly string[];
}): JSX.Element {
  const { row, d, readOnly, services } = props;
  const dirtyAll = props.dirty;
  return (
    <header class="scn-viewer__head">
      <div>
        <h2 class="scn-detail__title">
          {row.name}
          {dirtyAll.length > 0 ? " *" : ""}
        </h2>
        <span class="muted" data-testid="scenario-kind">
          {kindOf(row)}
        </span>
      </div>
      <span class="scn-actions">
        <a class="ui-button ui-button--primary" href={playHref(row.id)}>
          Play
        </a>
        {readOnly ? null : (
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
        <HeaderTools d={d} services={services} readOnly={readOnly} />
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
  readonly picked: Picked;
  readonly onPick: (group: keyof Picked, name: string) => void;
  readonly onGo: (name: string) => void;
}): JSX.Element {
  const { tab, d, row, services, readOnly } = props;
  const shared = {
    images: { files: d.assets, unsaved: new Set(d.unsavedAssets), onAdd: d.addAsset },
    row,
    texts: d.texts,
    baseline: d.baseline,
    epoch: d.epoch,
    readOnly,
    labels: d.labels,
    formatOf: d.formatOfName,
    problems: d.versionProblems,
    links: (name: string) => linksOf(d, name),
    onGo: props.onGo,
    onChange: d.change,
    onSave: (name: string) => {
      void d.save([name]);
    },
    onDiscard: (name: string) => {
      d.discard([name]);
    },
    ...severalOf(d),
  };
  return (
    <>
      {tab === "manifest" ? (
        <FileTabs
          {...shared}
          {...pickOf(props, "manifest")}
          section="manifest"
          empty="This scenario has no Manifest elements."
        />
      ) : null}
      {tab === "blueprint" ? (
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
            d.change(name, newBlueprintText(row.name));
          }}
        />
      ) : null}
      {tab === "library" ? (
        <FileTabs
          {...shared}
          {...pickOf(props, "library")}
          section="library"
          empty="This scenario has no Library elements."
          assets={{
            files: d.assets,
            unsaved: new Set(d.unsavedAssets),
            onAdd: d.addAsset,
          }}
        />
      ) : null}
      {tab === "ai" ? (
        <AiPane scope={{ kind: "all" }} files={d.texts} what="whole scenario" />
      ) : null}
    </>
  );
}

/** What a visual editor uses to change and save several files together (issue #152). */
function severalOf(d: Draft) {
  return {
    metaFile: d.metaFile,
    dirtyIn: d.dirtyIn,
    onSaveMany: (names: readonly string[]): void => {
      void d.save(names);
    },
    onDiscardMany: d.discard,
  };
}

interface Picked {
  readonly manifest?: string;
  readonly library?: string;
}

/** The scenario's files that `name` uses, in tab order, for its "Dependencies" buttons. */
function linksOf(d: Draft, name: string): readonly Link[] {
  const formatOfFile = d.formatOfName;
  const uses = dependenciesOf(formatOfFile(name) ?? "");
  // In the order of the tabs: the sections, then each section's sub-tabs.
  return SECTIONS.flatMap((section) => {
    const { files, games } = tabOrder(d.groups[section], formatOfFile, (n) => d.texts.get(n));
    const links = files
      .filter((n) => uses.includes(formatOfFile(n) ?? ""))
      .map((n) => ({
        name: n,
        section,
        label: n === d.floorFile ? "Blueprint" : (d.labels.get(n) ?? n),
      }));
    // The banks of the games are one element, so one button, where their one tab is.
    const first = games[0];
    if (first !== undefined && uses.includes(PUZZLE_BANK))
      links.push({ name: first, section, label: "Minigames" });
    return links;
  });
}

/** The sections in the order of their tabs. */
const SECTIONS = ["blueprint", "manifest", "library"] as const;
type Section = (typeof SECTIONS)[number];

interface Link {
  readonly name: string;
  readonly label: string;
  readonly section: Section;
}

/**
 * A section's files in the order of its sub-tabs: the furnishing bank (the Assets tab), the other
 * files, then the puzzle banks, which share the Minigames tab.
 */
function tabOrder(
  names: readonly string[],
  formatOf: (name: string) => string | undefined,
  textOf: (name: string) => string | undefined,
) {
  const bank = names.find((n) => formatOf(n) === FURNISHING_BANK);
  const games = byGame(
    names.filter((n) => formatOf(n) === PUZZLE_BANK),
    textOf,
  );
  const plain = names.filter((n) => n !== bank && !games.includes(n));
  return { bank, games, files: [...(bank === undefined ? [] : [bank]), ...plain] };
}

/** The files and picked sub-tab of Manifest or Library; the key keeps their state apart. */
function pickOf(
  props: {
    readonly d: Draft;
    readonly picked: Picked;
    readonly onPick: (group: keyof Picked, name: string) => void;
  },
  group: keyof Picked,
) {
  return {
    key: group,
    files: props.d.groups[group],
    picked: props.picked[group],
    onPick: (name: string): void => {
      props.onPick(group, name);
    },
  };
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
  const floorFile = layout.blueprint;
  const groups = {
    // The .scnr is not a sub-tab: it shows in the box above the section buttons.
    manifest: layout.setup.filter((n) => !isPackageFile(n)),
    blueprint: floorFile ? [floorFile] : [],
    library: layout.library,
  } as const;
  const metaFile = metaFileOf(row.id);
  /** The files a section's Save covers: its own and the `.scnr` shown above it. */
  const scopeOf = (id: keyof typeof groups): readonly string[] => [...groups[id], metaFile];
  /** From the saved text, so a typo in "format" is reported; a blank tab has its slot's. */
  const formatOfName = (n: string): string | undefined =>
    peekFormat(baseline.get(n) ?? texts.get(n)).format ?? layout.blanks.get(n);
  const labels = useMemo(
    () =>
      tabLabels(
        [...new Set([...groups.manifest, ...groups.library, ...groups.blueprint])],
        formatOfName,
        (n) => baseline.get(n) ?? texts.get(n),
      ),
    [baseline, groups.manifest.join("|"), groups.library.join("|")],
  );
  const versionProblems = useMemo(() => checkVersions(texts), [texts]);
  const allNames = [
    ...new Set([...groups.manifest, ...groups.blueprint, ...groups.library, metaFile]),
  ];
  return {
    groups,
    floorFile,
    metaFile,
    scopeOf,
    labels,
    formatOfName,
    versionProblems,
    allNames,
  };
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
  const folder = useWithSongs(folderById(row.id));
  const [baseline, setBaseline] = useState<Texts>(() =>
    folder ? textsOfFolder(folder) : new Map(),
  );
  const [texts, setTexts] = useState<Texts>(baseline);
  const [epoch, setEpoch] = useState(0);
  const [note, setNote] = useState("");
  const [refProblems, setRefProblems] = useState<readonly string[]>([]);
  const gl = useAssetDraft(folder);
  const g = useGroups(row, folder, baseline, texts);
  const { groups, floorFile, metaFile, scopeOf, versionProblems, allNames } = g;
  const state: DraftState = {
    services,
    row,
    folder,
    metaFile,
    texts,
    baseline,
    added: gl.added,
    savedAdded: gl.savedAdded,
  };
  const dirtyIn = (names: readonly string[]): string[] =>
    names.filter((n) =>
      gl.added.has(n) ? !gl.savedAdded.has(n) : texts.get(n) !== baseline.get(n),
    );
  /** A section has unsaved edits: in its files, and for the Library in its added GLBs. */
  const tabDirty = (id: keyof typeof groups): boolean =>
    dirtyIn([...groups[id], ...(id === "library" ? gl.unsaved : [])]).length > 0;
  const change = (name: string, text: string): void => {
    setTexts((m) => edited(m, baseline, name, text));
  };
  const { discard, save, refresh } = useDraftActions({
    state,
    gl,
    dirtyIn,
    set: { setTexts, setBaseline, setEpoch, setNote, setRefProblems },
    onSaved: props.onSaved,
  });
  const exportZip = (): void => {
    const zip = async (): Promise<void> => {
      setNote(exportScenarioZip(row, texts, folder && (await withSongs(folder))));
    };
    void zip().catch((error: unknown) => {
      setNote(`Not exported: ${error instanceof Error ? error.message : String(error)}`);
    });
  };
  return {
    baseline,
    texts,
    epoch,
    note,
    groups,
    scopeOf: (id: keyof typeof groups): readonly string[] => [
      ...scopeOf(id),
      ...(id === "library" ? gl.unsaved : []),
    ],
    labels: g.labels,
    formatOfName: g.formatOfName,
    versionProblems,
    floorFile,
    metaFile,
    allNames: [...allNames, ...gl.unsaved],
    assets: gl.assets,
    unsavedAssets: gl.unsaved,
    refProblems,
    tabDirty,
    dirtyIn,
    change,
    addAsset: gl.add,
    discard,
    save,
    refresh,
    exportZip,
  };
}

/** A shipped folder with its songs once they are here, for previews (web build, SCR-1280). */
function useWithSongs(folder: ScenarioFolder | undefined): ScenarioFolder | undefined {
  const [full, setFull] = useState<{ from: ScenarioFolder; to: ScenarioFolder }>();
  useEffect(() => {
    if (!folder?.songs) return;
    // Offline, the editor shows the sounds as missing.
    void withSongs(folder).then(
      (to) => {
        setFull({ from: folder, to });
      },
      () => undefined,
    );
  }, [folder]);
  return full && full.from === folder ? full.to : folder;
}

/** The setters and facts the draft's save, discard and refresh need. */
interface ActionArgs {
  readonly state: DraftState;
  readonly gl: ReturnType<typeof useAssetDraft>;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly set: {
    readonly setTexts: (m: Texts | ((m: Texts) => Texts)) => void;
    readonly setBaseline: (m: Texts | ((m: Texts) => Texts)) => void;
    readonly setEpoch: (f: (e: number) => number) => void;
    readonly setNote: (s: string) => void;
    readonly setRefProblems: (p: readonly string[]) => void;
  };
  readonly onSaved: (() => void) | undefined;
}

/** Discard, Save and Refresh of one scenario draft (SCR-101, SCR-103). */
function useDraftActions(a: ActionArgs) {
  const { state, gl, set } = a;
  const { services, row, baseline } = state;
  const discard = (names: readonly string[]): void => {
    gl.discard(names);
    set.setTexts((m) =>
      restored(
        m,
        baseline,
        names.filter((n) => !gl.added.has(n)),
      ),
    );
    set.setEpoch((e) => e + 1);
    set.setNote("Discarded unsaved changes.");
  };
  const save = async (names: readonly string[]): Promise<void> => {
    const out = await saveDraft(state, a.dirtyIn(names));
    if (!out) return;
    set.setNote(out.note);
    if (!out.saved) {
      set.setRefProblems(out.problems);
      return;
    }
    set.setRefProblems(out.warnings.map((w) => `Warning: ${w}`));
    set.setTexts((m) => new Map([...m, ...out.changed]));
    set.setBaseline((b) => new Map([...b, ...out.changed]));
    gl.markSaved(out.assetNames);
    set.setEpoch((e) => e + 1);
    a.onSaved?.();
  };
  const refresh = async (): Promise<void> => {
    if (row.source !== "user") return;
    const out = await refreshDraft(state, (c) => askRefreshChoice(services, c));
    set.setNote(out.note);
    if (!out.merged) return;
    set.setBaseline(out.next.baseline);
    set.setTexts(out.next.texts);
    gl.markSaved(out.nowSaved);
    set.setRefProblems([]);
    set.setEpoch((e) => e + 1);
    a.onSaved?.();
  };
  return { discard, save, refresh };
}

/** GLBs added in the editor, which of them are saved by now, and all the scenario's GLBs (SCR-102). */
function useAssetDraft(folder: ScenarioFolder | undefined) {
  const [added, setAdded] = useState<ReadonlyMap<string, Uint8Array>>(new Map());
  const [savedAdded, setSavedAdded] = useState<ReadonlySet<string>>(new Set());
  const assets = useMemo(
    () => new Map<string, Uint8Array>([...(folder?.assets ?? []), ...added]),
    [folder, added],
  );
  return {
    added,
    savedAdded,
    assets,
    unsaved: [...added.keys()].filter((n) => !savedAdded.has(n)),
    add: (path: string, bytes: Uint8Array): void => {
      setAdded((m) => new Map(m).set(path, bytes));
      setSavedAdded((s) => new Set([...s].filter((n) => n !== path)));
    },
    markSaved: (names: readonly string[]): void => {
      setSavedAdded((s) => new Set([...s, ...names]));
    },
    discard: (names: readonly string[]): void => {
      setAdded((m) => new Map([...m].filter(([k]) => !names.includes(k))));
    },
  };
}

/** `texts` with one file edited. A new file left blank is no file: it stays out (SCR-471). */
function edited(texts: Texts, baseline: Texts, name: string, text: string): Texts {
  const next = new Map(texts).set(name, text);
  if (text.trim() === "" && !baseline.has(name)) next.delete(name);
  return next;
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
        Save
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

/** What a marked tab says on hover, and to a screen reader as its description. */
function previewHint(previewers: readonly Previewer[] | undefined): string | undefined {
  return previewers?.length
    ? `Has a previewer: ${previewers.map((p) => p.label).join(", ")}`
    : undefined;
}

/** An eye beside a tab's name. */
function PreviewerIcon() {
  return (
    <svg class="scn-previews" viewBox="0 0 16 10" aria-hidden="true">
      <path d="M1 5c2-3 4.3-4 7-4s5 1 7 4c-2 3-4.3 4-7 4S3 8 1 5z" />
      <circle cx="8" cy="5" r="1.8" />
    </svg>
  );
}

function Tabs<T extends string>(props: {
  readonly items: readonly {
    readonly id: T;
    readonly label: string;
    /** Colors a section's tab. */
    readonly section?: Section | undefined;
    readonly dirty: boolean;
    readonly missing?: boolean;
    readonly disabled?: boolean;
    readonly hint?: string | undefined;
    /** Marks a tab whose element has more than text to show. */
    readonly previewer?: readonly Previewer[] | undefined;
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
          disabled={t.disabled === true}
          title={t.hint ?? previewHint(t.previewer)}
          class={`fp-tab${props.active === t.id ? " fp-tab--active" : ""}${t.missing ? " fp-tab--missing" : ""}${t.section ? ` scn-section--${t.section}` : ""}`}
          onClick={() => {
            props.onPick(t.id);
          }}
        >
          {t.label}
          {t.dirty ? " *" : ""}
          {t.missing ? " –" : ""}
          {t.previewer?.length ? <PreviewerIcon /> : null}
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

/** The GLB view of the Library's Assets tab: models, with the ones added and not saved yet (SCR-102). */
interface AssetsProps {
  readonly files: ReadonlyMap<string, Uint8Array>;
  readonly unsaved: ReadonlySet<string>;
  readonly onAdd: (path: string, bytes: Uint8Array) => void;
}

interface FilesProps {
  readonly assets?: AssetsProps;
  /** The scenario's picture files, for the Images and Pictures previews (SCR-550). */
  readonly images: AssetsProps;
  readonly files: readonly string[];
  readonly section: Section;
  readonly empty: string;
  readonly row: ScenarioSummary;
  readonly texts: Texts;
  readonly baseline: Texts;
  readonly epoch: number;
  readonly readOnly: boolean;
  readonly formatOf: (name: string) => string | undefined;
  readonly labels: ReadonlyMap<string, string>;
  readonly problems: readonly VersionProblem[];
  readonly links: (name: string) => readonly Link[];
  readonly onGo: (name: string) => void;
  readonly onChange: (name: string, text: string) => void;
  readonly onSave: (name: string) => void;
  readonly onDiscard: (name: string) => void;
  /** The `.scnr`, and several files at once, for the visual editors (#152). */
  readonly metaFile: string;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly onSaveMany: (names: readonly string[]) => void;
  readonly onDiscardMany: (names: readonly string[]) => void;
}

type FileSub = "visual" | "edit" | "schema" | "glb" | "preview" | "ai";

/** Refresh, Export zip and Help of the scenario header (SCR-100, SCR-101). */
function HeaderTools(props: {
  readonly d: Draft;
  readonly services: AppServices;
  readonly readOnly: boolean;
}): JSX.Element {
  const { d, services } = props;
  return (
    <>
      {props.readOnly ? null : (
        <button
          type="button"
          class="ui-button"
          title="Read the saved files again, for changes made outside the editor"
          onClick={() => {
            void d.refresh();
          }}
        >
          Refresh
        </button>
      )}
      <button type="button" class="ui-button" onClick={d.exportZip}>
        Export zip
      </button>
      <ScenarioHelpButton modals={services.modals} />
    </>
  );
}

const ASSETS_TAB = "assets:";
const FURNISHING_BANK = "9to5-furnishing-bank";
const IMAGE_BANK = "9to5-image-bank";
const AUDIO_BANK = "9to5-audio-bank";

/** The Library sub-tab that holds every puzzle bank, one tab per game below it (SCR-652). */
const GAMES_TAB = "minigames:";
/** A game's tab under Minigames when the scenario has no levels of its own for it (SCR-760). */
const BUILT_IN_TAB = "minigames:builtin:";

/** The game type of a {@link BUILT_IN_TAB} name, else undefined. */
const builtInGame = (name: string): string | undefined =>
  name.startsWith(BUILT_IN_TAB) ? name.slice(BUILT_IN_TAB.length) : undefined;

/** The built-in bank of a game as text, for its read-only Edit and Schema tabs. */
function builtInText(gameType: string | undefined): string | undefined {
  const bank = SHARED_BANKS.find((b) => b.gameType === gameType);
  return bank ? JSON.stringify(bank, null, 2) : undefined;
}

/** The game tabs under Minigames: the scenario's banks, and the built-in ones of the other games. */
function gameTabNames(
  banks: readonly string[],
  textOf: (name: string) => string | undefined,
): string[] {
  const text = (n: string): string | undefined => textOf(n) ?? builtInText(builtInGame(n));
  const own = new Set(banks.map((n) => peekGame(textOf(n))));
  const rest = SHARED_BANKS.filter((b) => !own.has(b.gameType)).map(
    (b) => `${BUILT_IN_TAB}${b.gameType}`,
  );
  return byGame([...banks, ...rest], text);
}

/**
 * A sub-tab per file (short names), each with the shared JSON editor and its Create from AI. In the
 * Library the furnishing bank and the GLB models share one **Assets** sub-tab, with a GLB view, and
 * the puzzle banks share one **Minigames** sub-tab.
 */
function FileTabs(
  props: FilesProps & {
    readonly picked: string | undefined;
    readonly onPick: (name: string) => void;
  },
): JSX.Element {
  const { assets } = props;
  const { bank, games, files } = tabOrder(props.files, props.formatOf, (n) => props.texts.get(n));
  const assetsId = assets ? (bank ?? ASSETS_TAB) : undefined;
  // Only the Library has the Assets tab, and only it has the minigames.
  const inner = assets ? gameTabNames(games, (n) => props.texts.get(n)) : games;
  // A Library without a furnishing bank still has its Assets tab, for the models.
  const added = assetsId !== undefined && bank === undefined ? [assetsId] : [];
  const ids = [...added, ...files, ...inner];
  const current = ids.find((n) => n === props.picked) ?? ids[0];
  if (current === undefined) return <p class="muted">{props.empty}</p>;
  const fileTab = (n: string, label: string) => ({
    id: n,
    label,
    dirty: props.texts.get(n) !== props.baseline.get(n),
    missing: !props.texts.has(n),
    previewer: previewersOf(props.formatOf(n)),
  });
  const inGames = inner.includes(current);
  const gameTabs = inner.map((n) => {
    const built = builtInGame(n);
    return built === undefined
      ? fileTab(n, props.labels.get(n) ?? n)
      : {
          id: n,
          label: gameLabel(built),
          dirty: false,
          missing: false,
          previewer: previewersOf(PUZZLE_BANK),
        };
  });
  const top = [...ids.filter((n) => !inner.includes(n)), ...(inner.length > 0 ? [GAMES_TAB] : [])];
  return (
    <div class="scn-nested">
      <Tabs
        nested
        active={inGames ? GAMES_TAB : current}
        onPick={(id) => {
          props.onPick(id === GAMES_TAB ? (inner[0] ?? id) : id);
        }}
        items={top.map((n) => {
          if (n === GAMES_TAB) {
            const dirty = gameTabs.some((t) => t.dirty);
            return { id: n, label: "Minigames", dirty, previewer: previewersOf(PUZZLE_BANK) };
          }
          if (n !== assetsId) return fileTab(n, props.labels.get(n) ?? n);
          const unsaved = (assets?.unsaved.size ?? 0) > 0;
          const previewer = previewersOf(FURNISHING_BANK);
          if (n === ASSETS_TAB) return { id: n, label: "Assets", dirty: unsaved, previewer };
          const tab = { ...fileTab(n, "Assets"), previewer };
          return { ...tab, dirty: tab.dirty || unsaved };
        })}
      />
      {inGames ? <Tabs nested active={current} onPick={props.onPick} items={gameTabs} /> : null}
      <FileBody
        // An element with a visual editor starts afresh, so it opens in it whatever was open before.
        key={
          current === assetsId
            ? "assets"
            : previewersOf(props.formatOf(current)).some((p) => p.id === "visual")
              ? current
              : "file"
        }
        {...props}
        current={current}
        glb={current === assetsId ? assets : undefined}
      />
    </div>
  );
}

/** The Preview sub-tab of the image bank and of the picture layout (SCR-550). */
function PicturePreview(props: FilesProps & { readonly current: string }): JSX.Element {
  const { current, images } = props;
  if (props.formatOf(current) === IMAGE_BANK) {
    return (
      <ImageBankPreview
        bankPath={current}
        text={props.texts.get(current)}
        assets={images.files}
        unsaved={images.unsaved}
        readOnly={props.readOnly}
        onAdd={images.onAdd}
      />
    );
  }
  const bank = [...props.texts.keys()].find((n) => props.formatOf(n) === IMAGE_BANK);
  return (
    <PictureLayoutPreview
      text={props.texts.get(current)}
      bankText={bank === undefined ? undefined : props.texts.get(bank)}
      bankPath={bank}
      assets={images.files}
    />
  );
}

/** What the audio bank's Preview and Create from AI work on (SCR-820). */
function soundProps(props: FilesProps & { readonly current: string }) {
  return {
    bankPath: props.current,
    files: props.texts,
    assets: props.images.files,
    readOnly: props.readOnly,
    onAdd: props.images.onAdd,
    onChange: props.onChange,
  };
}

/** The Preview sub-tab: a puzzle to play, the sounds or the pictures (SCR-651, SCR-550, SCR-820). */
function Preview(
  props: FilesProps & { readonly current: string; readonly text: string | undefined },
): JSX.Element {
  const { current, text } = props;
  if (props.formatOf(current) === AUDIO_BANK) return <AudioBankPreview {...soundProps(props)} />;
  return props.formatOf(current) === PUZZLE_BANK ? (
    <PuzzlePreviewTab key={current} name={current} text={text} texts={props.texts} />
  ) : (
    <PicturePreview {...props} current={current} />
  );
}

/** The Edit sub-tab: the element's JSON, with its own Save and Discard and its dependencies. */
function EditPane(
  props: FilesProps & {
    readonly current: string;
    readonly text: string | undefined;
    readonly dirty: boolean;
    readonly format: string | undefined;
    /** The game whose built-in levels this shows, read-only. */
    readonly builtIn: string | undefined;
  },
): JSX.Element {
  const { current, text, dirty, format, builtIn } = props;
  const levels = useMemo(
    () =>
      format === PUZZLE_BANK && builtIn === undefined ? builtInText(peekGame(text)) : undefined,
    [current],
  );
  const file = (
    <JsonFile
      name={builtIn === undefined ? current : `Built-in ${gameLabel(builtIn)} levels`}
      text={text}
      readOnly={props.readOnly || builtIn !== undefined}
      dirty={dirty}
      saveLabel={current.split("/").pop() ?? current}
      problem={props.problems.find((p) => p.file === current)?.message}
      format={format}
      onSave={() => {
        props.onSave(current);
      }}
      onDiscard={() => {
        props.onDiscard(current);
      }}
      onChange={(t) => {
        props.onChange(current, t);
      }}
      extra={<GoTo links={props.links(current)} from={props.section} onGo={props.onGo} />}
    />
  );
  if (levels === undefined) return file;
  return (
    <>
      {file}
      <details class="scn-levels">
        <summary>Built-in levels of this game · read-only</summary>
        <textarea
          class="fp-json__text"
          readOnly
          wrap="off"
          aria-label="Built-in levels"
          value={levels}
        />
      </details>
    </>
  );
}

const PEOPLE_BANK = "9to5-people-bank";

/** The sub-tabs of one element: what can be done with its file and its binaries. */
function subTabs(
  format: string | undefined,
  hasFile: boolean,
  dirty: boolean,
  glb: AssetsProps | undefined,
): { id: FileSub; label: string; dirty: boolean }[] {
  // The Assets tab has its models even without a furnishing bank.
  const found = previewersOf(glb ? FURNISHING_BANK : format);
  const tabs = (id: FileSub, changed: boolean) =>
    found.flatMap((p) => (p.id === id ? [{ id, label: p.label, dirty: changed }] : []));
  return [
    // The first sub-tab is the one shown: an element with a complete visual editor opens in it.
    ...tabs("visual", dirty),
    ...(hasFile ? [{ id: "edit" as const, label: "Edit", dirty }] : []),
    ...(hasFile ? [{ id: "schema" as const, label: "Schema", dirty: false }] : []),
    ...tabs("glb", (glb?.unsaved.size ?? 0) > 0),
    ...tabs("preview", false),
    // Minigame levels are built in, so no AI is asked to write them (SCR-760).
    ...(hasFile && format !== PUZZLE_BANK
      ? [{ id: "ai" as const, label: "Create from AI", dirty: false }]
      : []),
  ];
}

/** One element of the Library or Manifest: Edit and Create from AI, and GLB for the Assets sub-tab. */
function FileBody(
  props: FilesProps & { readonly current: string; readonly glb: AssetsProps | undefined },
): JSX.Element {
  const { current, glb } = props;
  const hasFile = current !== ASSETS_TAB;
  const [picked, setSub] = useState<FileSub | undefined>();
  const built = builtInGame(current);
  const text = built === undefined ? props.texts.get(current) : builtInText(built);
  const dirty = built === undefined && text !== props.baseline.get(current);
  const format = built === undefined ? props.formatOf(current) : PUZZLE_BANK;
  const items = subTabs(format, hasFile, dirty, glb);
  // The tab picked on another file may not exist on this one.
  const sub = !hasFile ? "glb" : (items.find((i) => i.id === picked)?.id ?? items[0]?.id);
  return (
    <>
      <Tabs nested active={sub ?? "edit"} onPick={setSub} items={items} />
      <SubBody {...props} sub={sub} text={text} dirty={dirty} format={format} built={built} />
    </>
  );
}

/** What the picked sub-tab of one element shows. */
function SubBody(
  props: FilesProps & {
    readonly current: string;
    readonly glb: AssetsProps | undefined;
    readonly sub: FileSub | undefined;
    readonly text: string | undefined;
    readonly dirty: boolean;
    readonly format: string | undefined;
    readonly built: string | undefined;
  },
): JSX.Element {
  const { current, glb, sub, text, dirty, format, built } = props;
  return (
    <>
      {sub === "glb" && glb ? (
        <AssetsTab
          assets={glb.files}
          unsaved={glb.unsaved}
          readOnly={props.readOnly}
          onAdd={glb.onAdd}
        />
      ) : sub === "visual" && format === PEOPLE_BANK ? (
        <PeopleViewer key={current} {...props} file={current} />
      ) : sub === "visual" ? (
        <AvatarEditor key={current} {...props} file={current} />
      ) : sub === "preview" && built !== undefined ? (
        <BuiltInPreviewTab key={current} gameType={built} texts={props.texts} />
      ) : sub === "preview" ? (
        <Preview {...props} current={current} text={text} />
      ) : sub === "edit" ? (
        <EditPane
          key={`${current}:${String(props.epoch)}`}
          {...props}
          current={current}
          text={text}
          dirty={dirty}
          format={format}
          builtIn={built}
        />
      ) : sub === "schema" ? (
        <SchemaView format={format ?? ""} text={text} />
      ) : (
        <ElementAi {...props} current={current} format={format} />
      )}
    </>
  );
}

/** An element's Create from AI: a schema to follow, or for sounds (media) a prompt per file. */
function ElementAi(
  props: FilesProps & { readonly current: string; readonly format: string | undefined },
): JSX.Element {
  const { current, format } = props;
  if (format === AUDIO_BANK) return <SoundAiPane {...soundProps(props)} />;
  return (
    <AiPane
      scope={{ kind: "file", name: current, ...(format ? { format } : {}) }}
      files={props.texts}
      what={`${props.labels.get(current) ?? current} element`}
    />
  );
}

/** "Dependencies:" and a button that opens the Edit tab of each file the current one uses. */
function GoTo(props: {
  readonly links: readonly Link[];
  /** The section of the current element: a button that leaves it is marked. */
  readonly from: Section;
  readonly onGo: (name: string) => void;
}): JSX.Element | null {
  if (props.links.length === 0) return null;
  return (
    <span class="scn-actions" role="group" aria-label="Dependencies">
      <span class="muted">Dependencies:</span>
      {props.links.map((l) => (
        <button
          key={l.name}
          type="button"
          class={`ui-button ui-button--small scn-dep scn-section--${l.section}`}
          title={`Open ${l.name} (${TOP_LABEL[l.section]}${l.section === props.from ? "" : ", another section"})`}
          onClick={() => {
            props.onGo(l.name);
          }}
        >
          {l.label}
          {l.section === props.from ? null : <span aria-hidden="true"> ↗</span>}
        </button>
      ))}
    </span>
  );
}

function FloorEdit(
  props: Parameters<typeof FloorSpecTab>[0] & {
    readonly dirty: boolean;
    readonly isSpec: boolean;
  },
): JSX.Element {
  const { file, text, dirty, isSpec } = props;
  if (file === undefined || text === undefined) {
    return (
      <p>
        <span class="muted">This scenario has no blueprint yet. </span>
        {props.readOnly ? null : (
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              props.onAdd(file ?? "bp/blueprint.json");
            }}
          >
            Add a starting blueprint
          </button>
        )}
      </p>
    );
  }
  return (
    <JsonFile
      key={`${file}:${String(props.epoch)}`}
      name={file}
      text={text}
      readOnly={props.readOnly}
      dirty={dirty}
      saveLabel={file.split("/").pop() ?? file}
      check={isSpec ? blueprintVerdict : undefined}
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
  );
}

type FloorSub = "edit" | "schema" | "view" | "test" | "ai";

/** Whether the blueprint text can be shown as a map; re-checked shortly after typing stops. */
function useViewable(text: string | undefined): boolean {
  const [ok, setOk] = useState(() => text !== undefined && viewableCheck(text) !== undefined);
  useEffect(() => {
    const timer = setTimeout(() => {
      setOk(text !== undefined && viewableCheck(text) !== undefined);
    }, 300);
    return () => {
      clearTimeout(timer);
    };
  }, [text]);
  return ok;
}

/** Blueprint tab: Edit (JSON and its controls), View (map and problems), Test and Create from AI. */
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
    () => /"format"\s*:\s*"9to5-blueprint"/.test(props.baselineText ?? text ?? ""),
    [file, props.epoch],
  );
  const viewable = useViewable(isSpec ? text : undefined);
  const dirty = text !== props.baselineText;
  const [floorId, setFloorId] = useState<string | undefined>();
  const [pick, setPick] = useState<TestPick>({ filter: "", start: undefined });
  const active = (sub === "view" || sub === "test") && !viewable ? "edit" : sub;
  return (
    <div class="scn-floor">
      <Tabs
        nested
        active={active}
        onPick={setSub}
        items={[
          { id: "edit" as const, label: "Edit", dirty },
          { id: "schema" as const, label: "Schema", dirty: false },
          ...(isSpec
            ? previewersOf("9to5-blueprint").map((p) => ({
                id: p.id as "view" | "test",
                label: p.label,
                dirty: false,
                disabled: !viewable,
                hint: viewable ? undefined : "Fix the JSON in Edit to see the map",
              }))
            : []),
          { id: "ai" as const, label: "Create from AI", dirty: false },
        ]}
      />
      <div hidden={active !== "edit"}>
        <FloorEdit {...props} dirty={dirty} isSpec={isSpec} />
      </div>
      {active === "schema" ? <SchemaView format="9to5-blueprint" text={text} /> : null}
      {active === "view" && file !== undefined && text !== undefined ? (
        <BlueprintView
          name={file}
          text={text}
          floorId={floorId}
          onFloor={setFloorId}
          onTestRoom={(start) => {
            setPick({ filter: start.roomId, start });
            setSub("test");
          }}
        />
      ) : null}
      {active === "test" && text !== undefined ? (
        <BlueprintTest services={props.services} text={text} pick={pick} onPick={setPick} />
      ) : null}
      {active === "ai" ? (
        <AiPane
          scope={{ kind: "file", name: file ?? "bp/blueprint.json", format: "9to5-blueprint" }}
          files={props.files}
          what="blueprint"
        />
      ) : null}
    </div>
  );
}

/** The three-way choice when a refresh finds files changed on disk and in the editor (SCR-101). */
function askRefreshChoice(
  services: AppServices,
  conflicts: readonly string[],
): Promise<"mine" | "disk" | "cancel"> {
  return services.modals.open<"mine" | "disk" | "cancel">({
    title: "Changes in two places",
    dismissResult: "cancel",
    render: (close) => (
      <div class="scn-leave" data-testid="refresh-conflict">
        <p>
          {conflicts.length === 1 ? "This file has" : "These files have"} unsaved changes in the
          editor and were also changed outside it:
        </p>
        <ul>
          {conflicts.map((c) => (
            <li key={c}>
              <code>{c}</code>
            </li>
          ))}
        </ul>
        <p>Which copy do you want to keep?</p>
        <span class="scn-actions">
          <button
            type="button"
            class="ui-button ui-button--primary"
            onClick={() => {
              close("mine");
            }}
          >
            Keep my edits
          </button>
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              close("disk");
            }}
          >
            Use the saved files
          </button>
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              close("cancel");
            }}
          >
            Cancel
          </button>
        </span>
      </div>
    ),
  });
}
