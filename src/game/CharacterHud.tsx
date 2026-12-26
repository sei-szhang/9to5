import type { ComponentChildren, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { Character } from "./Character";
import type { PlayerCard } from "./CharacterSheet";
import { MailIcon } from "./MailIcon";
import { RobotIcon } from "./RobotIcon";
import { playerMood } from "./mood";
import { SocialBars } from "./SocialBars";
import { StatBar } from "./StatBar";

/**
 * Top-left player block (round-3 item 22): the mail icon over one button (SCR-1220), then the
 * character (click for the character sheet) beside one box of the same height with three columns
 * (SCR-341): EP, PP and Reputation; Skill and Vibe; Power and Rules.
 */
export function CharacterHud(props: {
  readonly player: PlayerCard;
  readonly run: WorkWeekRun | undefined;
  readonly onOpenSheet: () => void;
  /** The button under the mail icon. */
  readonly below?: ComponentChildren;
  /** Opens the computer from the mail icon; used only with the Remote Work perk. */
  readonly onComputer: () => void;
  /** Back to Work from the mail icon's popup (SCR-1782). */
  readonly onTeleport: () => void;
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
  const mood = playerMood(run);
  // The portrait gives a small hop when the face changes, not on first sight.
  const [first] = useState(mood);
  const [moved, setMoved] = useState(false);
  if (!moved && mood !== first) setMoved(true);
  return (
    <div class="characterhud">
      {run ? (
        <div class="characterhud__side">
          <MailIcon
            unread={run.unread()}
            teleport={{ why: teleportBlocked(run), go: props.onTeleport }}
            onOpen={run.hasPerk("remote-work") ? props.onComputer : undefined}
          />
          {props.below}
        </div>
      ) : null}
      <button
        type="button"
        class="characterhud__character"
        aria-label={`Open the character sheet of ${player.name}`}
        data-testid="character-button"
        onClick={props.onOpenSheet}
      >
        <span
          key={mood}
          class={moved ? "characterhud__face characterhud__face--new" : "characterhud__face"}
        >
          <Character look={player.person} mood={mood} size={64} label={player.name} />
        </span>
      </button>
      {run && rep ? (
        <div class="characterhud__stats">
          <div class="characterhud__main">
            <p class="characterhud__pts">
              {run.gainsOff ? (
                <RobotIcon label="Auto play used: EP and PP are not recorded" />
              ) : null}
              <span>
                EP <strong data-testid="hud-ep">{String(run.ep)}</strong>
              </span>
              <span>
                PP <strong data-testid="hud-pp">{String(run.pp)}</strong>
              </span>
            </p>
            <StatBar
              label="Rep"
              value={run.reputation}
              min={rep.min}
              max={rep.max}
              minimum={run.minReputation}
            />
          </div>
          <SocialBars values={run.social} variant="hud" />
        </div>
      ) : null}
    </div>
  );
}

/** Why Back to Work cannot be used now; undefined when it can. */
function teleportBlocked(run: WorkWeekRun): string | undefined {
  if (!run.hasPerk("back-to-work"))
    return run.perkLock("back-to-work") ?? "Needs the perk Back to Work.";
  const wait = Math.ceil(run.teleportWait("back-to-work"));
  return wait > 0 ? `Teleport is ready in ${String(wait)} min.` : undefined;
}
