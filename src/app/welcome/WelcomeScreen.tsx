import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { isStartKey } from "./welcome";
import teamNarrow from "./team-narrow.webp";
import team from "./team.webp";
import "./welcome.css";

/**
 * The screen before the main menu (SCR-1380): the Topple & Co. team under "Welcome to Nine to
 * Five". Any click, tap or key goes on; the menu music starts with it (the player listens for the
 * same first action).
 */
export function WelcomeScreen({ onStart }: { readonly onStart: () => void }): JSX.Element {
  useEffect(() => {
    const press = (e: KeyboardEvent): void => {
      if (!isStartKey(e)) return;
      // So that the same press does nothing on the menu that follows.
      e.preventDefault();
      onStart();
    };
    window.addEventListener("keydown", press);
    return () => {
      window.removeEventListener("keydown", press);
    };
  }, []);
  return (
    <div class="welcome" onClick={onStart}>
      {/* The pictures are game renders, made for this screen. */}
      <picture>
        <source srcset={teamNarrow} media="(max-aspect-ratio: 1/1)" />
        <img class="welcome__team" src={team} alt="" />
      </picture>
      <div class="welcome__title">
        <h1>
          <small>Welcome to</small> Nine <span>to</span> Five
        </h1>
        <button type="button" class="welcome__start">
          <span class="welcome__click">Click to start</span>
          <span class="welcome__tap">Tap to start</span>
        </button>
      </div>
    </div>
  );
}
