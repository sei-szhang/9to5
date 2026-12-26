import { layoutFiles, type WorldSummary } from "../analyze";
import { FORMATS, PUZZLE_BANK, byGame, dependenciesOf, peekFormat, tabLabels } from "../formats";
import { type JSX } from "preact";
import { type WorldFolder, withSongs } from "../bundled";
import { useEffect, useMemo, useState } from "preact/hooks";
import { isPackageFile } from "../../../workweek";
import { metaFileOf } from "../meta";
import { checkVersions } from "../versions";
import { type AppServices } from "../../composition-root";
import { folderById } from "../useWorlds";
import { textsOfFolder } from "../store";
import { refreshDraft, saveDraft, type DraftState } from "../draft-ops";
import { FURNISHING_BANK, SECTIONS, type Link, type Texts } from "./types";
import { ScopeButtons } from "./tabs";
import { exportWorldZip } from "./export-zip";

/** The unsaved edits of the open world. */
export type Draft = ReturnType<typeof useDraft>;

/** Where a world comes from, in the words of the list's filters. */
export function kindOf(row: WorldSummary): string {
  if (row.source === "user") return "User world";
  return `${{ test: "Test", themed: "Themed", challenge: "Challenge" }[row.shelf]} world`;
}

/** What a visual editor uses to change and save several files together (issue #152). */
export function severalOf(d: Draft) {
  return {
    metaFile: d.metaFile,
    dirtyIn: d.dirtyIn,
    onSaveMany: (names: readonly string[]): void => {
      void d.save(names);
    },
    onDiscardMany: d.discard,
  };
}

/** The open tab and sub tab. */
export interface Picked {
  readonly manifest?: string;
  readonly library?: string;
}

/**
 * The world's files that `name` uses and then the ones that use it, each in tab order, for its
 * "Dependencies" and "Used by" buttons.
 */
export function linksOf(d: Draft, name: string): readonly Link[] {
  const format = d.formatOfName(name) ?? "";
  const uses = dependenciesOf(format);
  const users = FORMATS.map((f) => f.format).filter((f) => dependenciesOf(f).includes(format));
  return [...linksTo(d, uses), ...linksTo(d, users).map((l) => ({ ...l, back: true }))];
}

/** The world's files of the formats `wanted`, in tab order. */
function linksTo(d: Draft, wanted: readonly string[]): Link[] {
  const formatOfFile = d.formatOfName;
  // In the order of the tabs: the sections, then each section's sub-tabs.
  return SECTIONS.flatMap((section) => {
    const { files, games } = tabOrder(d.groups[section], formatOfFile, (n) => d.texts.get(n));
    const links = files
      .filter((n) => wanted.includes(formatOfFile(n) ?? ""))
      .map((n) => ({
        name: n,
        section,
        label: n === d.floorFile ? "Blueprint" : (d.labels.get(n) ?? n),
      }));
    // The banks of the games are one element, so one button, where their one tab is.
    const first = games[0];
    if (first !== undefined && wanted.includes(PUZZLE_BANK))
      links.push({ name: first, section, label: "Minigames" });
    return links;
  });
}

/**
 * A section's files in the order of its sub-tabs: the furnishing bank (the Assets tab), the other
 * files, then the puzzle banks, which share the Minigames tab.
 */
export function tabOrder(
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
export function pickOf(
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

/** What the viewer shows tabs for. */
export function TabScope(props: {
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
  row: WorldSummary,
  folder: WorldFolder | undefined,
  baseline: Texts,
  texts: Texts,
) {
  const layout = useMemo(() => layoutFiles(row, folder?.files ?? new Map()), [row, folder]);
  const floorFile = layout.blueprint;
  const groups = {
    // The .world is not a sub-tab: it shows in the box above the section buttons.
    manifest: layout.setup.filter((n) => !isPackageFile(n)),
    blueprint: floorFile ? [floorFile] : [],
    library: layout.library,
  } as const;
  const metaFile = metaFileOf(row.id);
  /** The files a section's Save covers: its own and the `.world` shown above it. */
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
 * The world's texts and their saved baseline: edit, discard and save by file name. A file is
 * dirty while its text differs from the baseline; saving writes it (the connected `content/user/` folder, else this
 * browser) and makes it the new baseline.
 */
export function useDraft(props: {
  readonly services: AppServices;
  readonly row: WorldSummary;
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
      setNote(exportWorldZip(row, texts, folder && (await withSongs(folder))));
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
function useWithSongs(folder: WorldFolder | undefined): WorldFolder | undefined {
  const [full, setFull] = useState<{ from: WorldFolder; to: WorldFolder }>();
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

/** Discard, Save and Refresh of one world draft (SCR-101, SCR-103). */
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

/** GLBs added in the editor, which of them are saved by now, and all the world's GLBs (SCR-102). */
function useAssetDraft(folder: WorldFolder | undefined) {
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
