import type { JSX } from "preact";
import { AssistBanner } from "../AssistBanner";
import { isMenuModal } from "../layer/modal";
import type { GameSession } from "../session";
import type { HudState } from "../session/types";
import type { Assistance } from "../use-assist";
import { DayClock, Hud } from "./hud";
import type { useOverlayState } from "./overlays";
import type { PlayWorkWeek } from "./types";

/**
 * The bottom center of the Play screen (SCR-2580): from the top down the auto play or hint banner,
 * the interact button and the time bar. They are one column the width of the screen, so that each
 * stays in the middle of it at any size, with no measured or computed offsets.
 */
export function BottomBar(props: {
  readonly hud: HudState | undefined;
  readonly assist: Assistance;
  readonly ww: PlayWorkWeek;
  readonly session: { current: GameSession | undefined };
  readonly overlays: ReturnType<typeof useOverlayState>;
}): JSX.Element {
  const o = props.overlays;
  // A Menu window that lets the clock run is up: the time bar stands over it (SCR-2360).
  const menuOpen = (o.bigMap || o.sheetOpen || o.exitOpen) && !o.paused;
  const clock = props.ww.run?.challenge ? undefined : props.hud?.clock;
  return (
    <div class="play__bottom">
      <AssistBanner assist={props.assist} />
      <Hud hud={props.hud} autoPlaying={props.assist.active} session={props.session} />
      <div class="play__bottom-row">
        {clock ? <DayClock clock={clock} front={menuOpen || isMenuModal(props.ww.modal)} /> : null}
      </div>
    </div>
  );
}
