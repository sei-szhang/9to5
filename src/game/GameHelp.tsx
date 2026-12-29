import type { JSX } from "preact";
import { fillStation } from "../workweek";
import { Button, Switch } from "../ui";
import collectibleShot from "./help-shots/collectible.webp";
import epShot from "./help-shots/ep.webp";
import objectiveShot from "./help-shots/objective.webp";
import ppShot from "./help-shots/pp.webp";
import reputationShot from "./help-shots/reputation.webp";
import socialShot from "./help-shots/social.webp";
import taskShot from "./help-shots/task.webp";
import { controlsKind, forDevice } from "./device-text";
import { HELP_TIPS } from "./help-topics";
import type { HelpTopic } from "./help-watch";
import { useStartPopupKeys } from "./start-popup";
import { useStationWords } from "./station-words";

const PICTURES: Readonly<Record<HelpTopic, string>> = {
  task: taskShot,
  collectible: collectibleShot,
  ep: epShot,
  pp: ppShot,
  "reputation-up": reputationShot,
  "reputation-down": reputationShot,
  "social-up": socialShot,
  "social-down": socialShot,
  objective: objectiveShot,
};

/** The "Show in-game help" setting, as the dialogs change it. */
export interface HelpSetting {
  readonly on: boolean;
  readonly set: (on: boolean) => void;
}

/** The setting's switch, in every in-game help dialog. */
export function HelpSwitch({ help }: { readonly help: HelpSetting }): JSX.Element {
  return (
    <Switch id="in-game-help" label="Show in-game help" checked={help.on} onChange={help.set} />
  );
}

/** One in-game help dialog (SCR-2480). The clock waits while it is open. */
export function GameHelp(props: {
  readonly topic: HelpTopic;
  readonly help: HelpSetting;
  readonly onClose: () => void;
}): JSX.Element {
  const dialog = useStartPopupKeys(props.onClose);
  const words = useStationWords();
  const tip = HELP_TIPS[props.topic];
  return (
    <div class="play__scrim game-help">
      <div
        ref={dialog}
        tabIndex={-1}
        class="play__dialog game-help__dialog"
        role="dialog"
        aria-modal="true"
        aria-label={tip.title}
        data-testid="game-help"
      >
        <h2>{tip.title}</h2>
        <img class="game-help__shot" src={PICTURES[props.topic]} alt={tip.alt} />
        {tip.lines.map((line) => (
          <p key={line}>{fillStation(forDevice(line, controlsKind()), words)}</p>
        ))}
        <div class="game-help__foot">
          <HelpSwitch help={props.help} />
          <Button variant="primary" onClick={props.onClose}>
            OK
          </Button>
        </div>
      </div>
    </div>
  );
}
