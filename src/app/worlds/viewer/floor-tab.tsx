import { type JSX } from "preact";
import { JsonFile } from "../JsonFile";
import {
  BlueprintTest,
  BlueprintView,
  blueprintVerdict,
  type TestPick,
  viewableCheck,
} from "../../plans/BlueprintPanel";
import { useEffect, useMemo, useState } from "preact/hooks";
import { type AppServices } from "../../composition-root";
import { previewersOf } from "../previewers";
import { SchemaView } from "../SchemaView";
import { AiPane } from "../AiPane";
import { type FilesProps, type Texts, UNSAVED } from "./types";
import { GoTo } from "./previews";
import { takeTestReturn } from "../../plans/test-return";
import { Tabs } from "./tabs";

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
        <span class="muted">This world has no blueprint yet. </span>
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
      links={<GoTo links={props.links(file)} from="blueprint" onGo={props.onGo} />}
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

/** Why View and Test are off, if they are (SCR-1790). */
function mapOffOf(unsaved: boolean, viewable: boolean): string | undefined {
  if (unsaved) return UNSAVED;
  return viewable ? undefined : "Fix the JSON in Edit to see the map";
}

/** The sub-tab shown: Edit in place of one that is off. */
function shownSub(sub: FloorSub, unsaved: boolean, mapOff: string | undefined): FloorSub {
  const off = sub === "ai" ? unsaved : (sub === "view" || sub === "test") && mapOff !== undefined;
  return off ? "edit" : sub;
}

/** The sub-tabs of the Blueprint. */
function subTabs(at: {
  readonly isSpec: boolean;
  readonly dirty: boolean;
  readonly unsaved: boolean;
  readonly mapOff: string | undefined;
}) {
  const map = at.isSpec ? previewersOf("9to5-blueprint") : [];
  return [
    { id: "edit" as const, label: "Edit", dirty: at.dirty },
    { id: "schema" as const, label: "Schema", dirty: false },
    ...map.map((p) => ({
      id: p.id as "view" | "test",
      label: p.label,
      dirty: false,
      disabled: at.mapOff !== undefined,
      hint: at.mapOff,
    })),
    {
      id: "ai" as const,
      label: "Create from AI",
      dirty: false,
      disabled: at.unsaved,
      hint: at.unsaved ? UNSAVED : undefined,
    },
  ];
}

/** Blueprint tab: Edit (JSON and its controls), View (map and problems), Test and Create from AI. */
export function FloorSpecTab(props: {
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
  readonly worldId: string;
  /** The files that use the blueprint, and the way to one of them. */
  readonly links: FilesProps["links"];
  readonly onGo: (name: string) => void;
  /** Something in the world is not saved: View, Test and Create from AI are off (SCR-1790). */
  readonly unsaved: boolean;
}): JSX.Element {
  const { file, text, unsaved } = props;
  const [back] = useState(() => takeTestReturn(props.worldId));
  const [sub, setSub] = useState<FloorSub>(back ? "test" : "edit");
  // Decided once per file from its saved text, so a typo while editing never swaps the editor.
  const isSpec = useMemo(
    () => /"format"\s*:\s*"9to5-blueprint"/.test(props.baselineText ?? text ?? ""),
    [file, props.epoch],
  );
  const viewable = useViewable(isSpec ? text : undefined);
  const dirty = text !== props.baselineText;
  const [floorId, setFloorId] = useState<string | undefined>();
  const [pick, setPick] = useState<TestPick>(back?.pick ?? { filter: "", start: undefined });
  const mapOff = mapOffOf(unsaved, viewable);
  const active = shownSub(sub, unsaved, mapOff);
  return (
    <div class="scn-floor">
      <Tabs
        nested
        active={active}
        onPick={setSub}
        items={subTabs({ isSpec, dirty, unsaved, mapOff })}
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
        <BlueprintTest
          services={props.services}
          text={text}
          pick={pick}
          onPick={setPick}
          worldId={props.worldId}
        />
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
