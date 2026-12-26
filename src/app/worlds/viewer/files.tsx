import { type AppServices } from "../../composition-root";
import { type JSX } from "preact";
import { WorldHelpButton } from "../MapHelp";
import { PUZZLE_BANK, byGame, peekGame } from "../formats";
import { SHARED_BANKS, gameLabel } from "../../../workweek";
import { previewersOf } from "../previewers";
import { useState } from "preact/hooks";
import { AssetsTab } from "../AssetsTab";
import { PeopleViewer } from "../visual/PeopleViewer";
import { CharacterEditor } from "../visual/CharacterEditor";
import { BuiltInPreviewTab } from "../PuzzlePreviewTab";
import { SchemaView } from "../SchemaView";
import { SoundAiPane } from "../SoundTabs";
import { AiPane } from "../AiPane";
import { tabOrder, type Draft } from "./draft";
import { BUILT_IN_TAB, EditPane, Preview, builtInGame, builtInText, soundProps } from "./previews";
import { AUDIO_BANK, FURNISHING_BANK, type AssetsProps, type FilesProps } from "./types";
import { Tabs } from "./tabs";

type FileSub = "visual" | "edit" | "schema" | "glb" | "preview" | "ai";

/** Refresh, Export zip and Help of the world header (SCR-100, SCR-101). */
export function HeaderTools(props: {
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
      <WorldHelpButton modals={services.modals} />
    </>
  );
}

const ASSETS_TAB = "assets:";

/** The Library sub-tab that holds every puzzle bank, one tab per game below it (SCR-652). */
const GAMES_TAB = "minigames:";

/** The game tabs under Minigames: the world's banks, and the built-in ones of the other games. */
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
export function FileTabs(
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
          const tab = { ...fileTab(n, props.labels.get(n) ?? "Assets"), previewer };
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
        <CharacterEditor key={current} {...props} file={current} />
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
