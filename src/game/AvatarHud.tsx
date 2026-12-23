import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { Avatar } from "./Avatar";
import type { PlayerCard } from "./CharacterSheet";
import { MailIcon } from "./MailIcon";
import { SocialBars } from "./SocialBars";
import { StatBar } from "./StatBar";

/**
 * Top-left player block (round-3 item 22): the avatar (click for the character sheet) beside one
 * box of the same height with three columns (SCR-341): EP, PP and Reputation; Skill and Vibe;
 * Power and Rules.
 */
export function AvatarHud(props: {
  readonly player: PlayerCard;
  readonly run: WorkWeekRun | undefined;
  readonly onOpenSheet: () => void;
}): JSX.Element {
  const { run, player } = props;
  const [, tick] = useState(0);
  // The run changes outside Preact's view (tasks, mail); re-read it twice a second.
  useEffect(() => {
    const h = setInterval(() => {
      tick((n) => n + 1);
    }, 500);
    return () => {
      clearInterval(h);
    };
  }, []);
  const rep = run?.files.rules.reputation;
  return (
    <div class="avatarhud">
      <button
        type="button"
        class="avatarhud__avatar"
        aria-label={`Open the character sheet of ${player.name}`}
        data-testid="avatar-button"
        onClick={props.onOpenSheet}
      >
        <Avatar look={player.person} size={64} label={player.name} />
      </button>
      {run && rep ? (
        <div class="avatarhud__stats">
          <div class="avatarhud__main">
            <p class="avatarhud__pts">
              <span>
                EP <strong data-testid="hud-ep">{String(run.ep)}</strong>
              </span>
              <span>
                PP <strong data-testid="hud-pp">{String(run.pp)}</strong>
              </span>
            </p>
            <StatBar label="Rep" value={run.reputation} min={rep.min} max={rep.max} />
          </div>
          <SocialBars values={run.social} variant="hud" />
        </div>
      ) : null}
      {run ? <MailIcon unread={run.unread()} /> : null}
    </div>
  );
}
