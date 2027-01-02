import type { JSX } from "preact";
import { GAME_SPEEDS, GAME_SPEED_FACTORS, type GameSpeed } from "../../core";
import { Field, RangeInput, Section, Segmented, Switch } from "../../ui";
import type { SectionProps } from "./section-props";

const SPEED_LABELS: Readonly<Record<GameSpeed, string>> = {
  "very-slow": "Very slow",
  slow: "Slow",
  normal: "Normal",
  fast: "Fast",
  "very-fast": "Very fast",
};

/** Settings → Game. */
export function GameSection({ draft, update }: SectionProps): JSX.Element {
  return (
    <Section title="Gameplay" description="Applies as soon as you save, also during a run.">
      <Field
        id="game-speed"
        label="Game speed"
        hint="How fast the clock runs and everyone moves. Normal is 6 real minutes per workday."
      >
        <RangeInput
          id="game-speed"
          value={GAME_SPEEDS.indexOf(draft.game.speed)}
          min={0}
          max={GAME_SPEEDS.length - 1}
          step={1}
          format={() => {
            const speed = draft.game.speed;
            const percent = Math.round((GAME_SPEED_FACTORS[speed] - 1) * 100);
            const change =
              percent === 0 ? "" : ` (${percent > 0 ? "+" : "−"}${String(Math.abs(percent))}%)`;
            return `${SPEED_LABELS[speed]}${change}`;
          }}
          describedBy="game-speed-hint"
          onChange={(i) => {
            update((s) => (s.game.speed = GAME_SPEEDS[i] ?? "normal"));
          }}
        />
      </Field>
      <div class="ui-field">
        <span class="ui-field__label">Interaction text speed</span>
        <Segmented
          name="text-speed"
          legend="Interaction text speed"
          value={draft.game.textSpeed}
          options={[
            { value: "slow", label: "Slow" },
            { value: "normal", label: "Normal" },
            { value: "fast", label: "Fast" },
            { value: "instant", label: "Instant" },
          ]}
          onChange={(v) => {
            update((s) => (s.game.textSpeed = v));
          }}
        />
      </div>
      <Switch
        id="show-help"
        label="Show in-game help"
        checked={draft.game.inGameHelp}
        onChange={(v) => {
          update((s) => (s.game.inGameHelp = v));
        }}
      />
      {typeof navigator.vibrate === "function" ? (
        <Switch
          id="vibrate"
          label="Vibrate on rewards"
          checked={draft.game.vibrate}
          onChange={(v) => {
            update((s) => (s.game.vibrate = v));
          }}
        />
      ) : null}
    </Section>
  );
}
