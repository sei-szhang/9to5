/** A picture on a wall and a collectible just found, in the interaction panel (SCR-1880). */
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ZoomImage } from "../../ui";
import type { WorkWeekRun } from "../../workweek";
import { CountBar } from "../CountBar";
import { Panel } from "../WorkWeekPanels";
import { Dock } from "./Dock";

interface ThingProps {
  readonly run: WorkWeekRun;
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly onClose: () => void;
}

/** A picture up close with its words (SCR-550). */
export function PictureDock(props: ThingProps & { readonly pictureId: string }) {
  const [looking, setLooking] = useState(false);
  const view = props.run.picture(props.pictureId);
  if (!view) return null;
  const url = props.images?.get(view.imageId);
  return (
    <>
      <Dock
        label={view.title}
        onClose={props.onClose}
        leave="Step away"
        testId="picture-panel"
        picture={url === undefined ? "🖼️" : <img src={url} alt={view.title} />}
        name={view.title}
        line={view.text}
        options={
          url === undefined
            ? []
            : [
                {
                  label: "Look closer",
                  onPick: () => {
                    setLooking(true);
                  },
                },
              ]
        }
      />
      {looking && url !== undefined ? (
        <Panel
          title={view.title}
          onClose={() => {
            setLooking(false);
          }}
          theme="task"
        >
          <div class="ww-picture">
            <ZoomImage imageClass="ww-picture__image" src={url} alt={view.title} />
          </div>
        </Panel>
      ) : null}
    </>
  );
}

/** A collectible just picked up (SCR-1071): a first-ever find stands out from a refind. */
export function CollectibleDock(
  props: ThingProps & { readonly id: string; readonly first: boolean },
): JSX.Element | null {
  const find = props.run.findOf(props.id, props.first);
  if (!find) return null;
  const url = props.images?.get(find.item.imageId);
  return (
    <Dock
      label={find.item.name}
      onClose={props.onClose}
      leave="Continue"
      testId="find-panel"
      picture={
        url === undefined ? (
          "🎁"
        ) : (
          <img class={find.first ? "collect-find--first" : ""} src={url} alt="" />
        )
      }
      name={find.item.name}
      role={
        <strong class="collect-find__tag">{find.first ? "✨ New find!" : "Found again"}</strong>
      }
      line={find.item.flavor}
      options={[]}
    >
      <CountBar label={find.set} value={find.got} total={find.total} />
    </Dock>
  );
}
