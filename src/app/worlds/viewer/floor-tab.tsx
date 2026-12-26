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
import { type Texts } from "./types";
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
