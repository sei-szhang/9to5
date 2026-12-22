import type { JSX } from "preact";
import type { Settings } from "../../core";
import type { AppServices } from "../composition-root";
import { menuPlayer, TRACKS } from "./menu-player";

const ICONS = {
  previous: "M7 6h2v12H7zM19 6v12l-9-6z",
  play: "M8 5v14l11-7z",
  pause: "M7 5h4v14H7zM13 5h4v14h-4z",
  next: "M15 6h2v12h-2zM5 6l9 6-9 6z",
  repeat: "M7 7h10v3l4-4-4-4v3H5v6h2zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2z",
  shuffle:
    "M14 4l2 2-3 3 1.4 1.4 3-3L20 10V4zM4 5.4 5.4 4l13 13 2.1-2.1V20h-5.1l2-2zM4 18.6l4.6-4.6 1.4 1.4L5.4 20z",
  sound: "M4 9v6h4l5 5V4L8 9zM16 8.5v7a4.5 4.5 0 0 0 0-7z",
  muted:
    "M4 9v6h4l5 5V4L8 9zM16.4 9 15 10.4l1.6 1.6-1.6 1.6 1.4 1.4 1.6-1.6 1.6 1.6 1.4-1.4-1.6-1.6 1.6-1.6L19.6 9 18 10.6z",
} as const;

function Key(props: {
  readonly icon: keyof typeof ICONS;
  readonly label: string;
  readonly pressed?: boolean;
  readonly onClick: () => void;
}): JSX.Element {
  return (
    <button
      type="button"
      class="mini-player__key"
      aria-label={props.label}
      title={props.label}
      aria-pressed={props.pressed}
      onClick={props.onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[props.icon]} fill="currentColor" />
      </svg>
    </button>
  );
}

/** The main menu's small music player, bottom right: the track, who made it, and its keys. */
export function MiniPlayer({ services }: { readonly services: AppServices }): JSX.Element | null {
  const state = menuPlayer.state.value;
  const { audio } = services.settings.shown.value;
  const track = TRACKS[state.index];
  if (!track) return null;
  const save = (menu: Partial<Settings["audio"]["menu"]>, muted?: boolean): void => {
    const saved = services.settings.settings.value;
    void services.settings.save({
      ...saved,
      audio: {
        ...saved.audio,
        muted: muted ?? saved.audio.muted,
        menu: { ...saved.audio.menu, ...menu },
      },
    });
  };
  const muted = audio.muted || audio.menu.muted;
  return (
    <aside class="mini-player" aria-label="Menu music" data-menu-player>
      <p class="mini-player__track">
        <strong>{track.label}</strong> <span>by {track.credit}</span>
      </p>
      <div class="mini-player__keys">
        <Key
          icon="previous"
          label="Previous track"
          onClick={() => {
            menuPlayer.skip(-1);
          }}
        />
        <Key
          icon={state.on ? "pause" : "play"}
          label={state.on ? "Pause music" : "Play music"}
          onClick={() => {
            menuPlayer.toggle();
          }}
        />
        <Key
          icon="next"
          label="Next track"
          onClick={() => {
            menuPlayer.skip(1);
          }}
        />
        <Key
          icon="repeat"
          label="Repeat this track"
          pressed={audio.menu.repeat}
          onClick={() => {
            save({ repeat: !audio.menu.repeat });
          }}
        />
        <Key
          icon="shuffle"
          label="Shuffle"
          pressed={audio.menu.shuffle}
          onClick={() => {
            save({ shuffle: !audio.menu.shuffle });
          }}
        />
        <Key
          icon={muted ? "muted" : "sound"}
          label={muted ? "Unmute" : "Mute"}
          pressed={muted}
          onClick={() => {
            // Unmuting here also lifts "Mute all sound", or the button would seem broken.
            save({ muted: !muted }, muted ? false : undefined);
          }}
        />
      </div>
    </aside>
  );
}
