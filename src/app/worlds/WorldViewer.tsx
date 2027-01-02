import { type AppServices } from "../composition-root";
import { type WorldSummary } from "./analyze";
import { type JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { previewersOf } from "./previewers";
import { newBlueprintText } from "./template";
import { AiPane } from "./AiPane";
import {
  TabScope,
  linksOf,
  pickOf,
  severalOf,
  type Draft,
  type Picked,
  useDraft,
} from "./viewer/draft";
import { AUDIO_BANK, TOP_LABEL, UNSAVED, type TabId } from "./viewer/types";
import { soundsViewOf } from "../router";
import { editorRefresh } from "./WorldToolbar";
import { BrokenLinks, VersionList, ViewerHeader, useLeaveGuard } from "./viewer/header";
import { UpgradeOffer } from "./viewer/upgrade-offer";
import { WorldFileBox } from "./viewer/world-file";
import { Tabs } from "./viewer/tabs";
import { FileTabs } from "./viewer/files";
import { FloorSpecTab } from "./viewer/floor-tab";

/**
 * World Editor: one world as a whole, in four tabs (SCR-045, SCR-054). **Manifest** holds the
 * scenario elements (`cfg/`); **Blueprint** the building (edit/view/test, or Create from AI); **Library**
 * one sub-tab per bank; **Create from AI** the spec for a whole world. The `.world` package shows
 * in a box above the section buttons, so it stays visible on every sub-tab, with only its
 * author-style fields editable. Presets are read-only. For the rest the header Save and Discard
 * cover the whole world, each tab and sub-tab shows `*` while it has unsaved edits, Manifest and
 * Library have "Save <section>" (the Blueprint is one file) and each JSON file its own Save and
 * Discard. Leaving with unsaved edits asks.
 */
export function WorldViewer(props: {
  readonly services: AppServices;
  readonly row: WorldSummary;
  readonly onSaved?: () => void;
}): JSX.Element {
  const { row, services } = props;
  const readOnly = row.source === "preset";
  const d = useDraft(props);
  const { tab, setTab, picked, setPicked, startSub } = useOpenTabs(d);
  const dirtyAll = d.dirtyIn(d.allNames);
  useLeaveGuard(services, row.name, dirtyAll.length > 0);
  useEditorRefresh(d, row);
  const unsaved = dirtyAll.length > 0;
  const shown = tab === "ai" && unsaved ? "blueprint" : tab;
  const scope = shown === "ai" ? [] : d.scopeOf(shown);
  return (
    <section class="scn-viewer">
      <ViewerHeader row={row} d={d} readOnly={readOnly} services={services} dirty={dirtyAll} />
      <p class="muted" aria-live="polite">
        {readOnly
          ? "Built-in worlds are read-only; press Copy in the list to get one you can edit. "
          : ""}
        {d.note}
      </p>
      <UpgradeOffer d={d} row={row} services={services} onMade={props.onSaved} />
      <VersionList problems={d.versionProblems} />
      <BrokenLinks problems={d.refProblems} />
      <WorldFileBox row={row} d={d} readOnly={readOnly} />
      <Tabs
        items={(["blueprint", "manifest", "library", "ai"] as const).map((id) => ({
          id,
          label: TOP_LABEL[id],
          section: id === "ai" ? undefined : id,
          dirty: id !== "ai" && d.tabDirty(id),
          missing: id === "blueprint" && d.floorFile === undefined,
          previewer: id === "blueprint" ? previewersOf("9to5-blueprint") : undefined,
          disabled: id === "ai" && unsaved,
          hint: id === "ai" && unsaved ? UNSAVED : undefined,
        }))}
        active={shown}
        onPick={setTab}
      />
      {readOnly || shown === "ai" || shown === "blueprint" ? null : (
        <TabScope
          label={TOP_LABEL[shown]}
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
        tab={shown}
        unsaved={unsaved}
        d={d}
        row={row}
        services={services}
        readOnly={readOnly}
        startSub={startSub}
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

/**
 * The tab shown and the sub-tabs picked in Manifest and in Library, kept here so "Go to" can set
 * them. A link from the Studio opens the world on its sounds (SCR-2611).
 */
function useOpenTabs(d: Draft) {
  const [sounds] = useState(() => soundsViewOf(location.hash));
  const [tab, setTab] = useState<TabId>(sounds ? "library" : "blueprint");
  const [picked, setPicked] = useState<Picked>(() => {
    const bank = d.groups.library.find((n) => d.formatOfName(n) === AUDIO_BANK);
    return sounds && bank !== undefined ? { library: bank } : {};
  });
  const startSub = sounds ? ("preview" as const) : undefined;
  return { tab, setTab, picked, setPicked, startSub };
}

/** Offers Refresh at the top right while the world shown is one read from disk (SCR-1790). */
function useEditorRefresh(d: Draft, row: WorldSummary): void {
  const refresh = useRef(d.refresh);
  refresh.current = d.refresh;
  const onDisk = row.source === "user" && row.location === "disk";
  useEffect(() => {
    if (!onDisk) return undefined;
    editorRefresh.value = () => {
      void refresh.current();
    };
    return () => {
      editorRefresh.value = undefined;
    };
  }, [onDisk]);
}

function TabBody(props: {
  readonly tab: TabId;
  readonly d: Draft;
  readonly row: WorldSummary;
  readonly services: AppServices;
  readonly readOnly: boolean;
  /** Something is not saved, so Create from AI is off (SCR-1790). */
  readonly unsaved: boolean;
  readonly picked: Picked;
  /** The element sub-tab to open first. */
  readonly startSub: "preview" | undefined;
  readonly onPick: (group: keyof Picked, name: string) => void;
  readonly onGo: (name: string) => void;
}): JSX.Element {
  const { tab, d, row, services, readOnly } = props;
  const shared = {
    images: { files: d.assets },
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
    aiOff: props.unsaved ? UNSAVED : undefined,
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
          empty="This world has no Manifest elements."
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
          worldId={row.id}
          links={shared.links}
          onGo={shared.onGo}
          unsaved={props.unsaved}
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
          startSub={props.startSub}
          empty="This world has no Library elements."
          assets={{ files: d.assets }}
        />
      ) : null}
      {tab === "ai" ? <AiPane scope={{ kind: "all" }} files={d.texts} what="whole world" /> : null}
    </>
  );
}
