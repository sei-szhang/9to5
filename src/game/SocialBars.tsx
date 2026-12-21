import type { JSX } from "preact";
import {
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  SOCIAL_MAX,
  SOCIAL_MIN,
  signed,
  type SocialAxis,
} from "../workweek";
import { StatBar } from "./StatBar";

/**
 * The four social capital bars (round-3 item 37, SCR-090), each in its own color, filled from 0:
 * short labels on the HUD, full names with their poles on the character sheet and scorecard. An
 * optional `change` adds today's delta beside each label.
 */
export function SocialBars(props: {
  readonly values: Readonly<Record<SocialAxis, number>>;
  readonly variant: "hud" | "full";
  readonly change?: Readonly<Record<SocialAxis, number>> | undefined;
}): JSX.Element {
  const full = props.variant === "full";
  return (
    <div
      class={`socialbars socialbars--${props.variant}`}
      data-testid={`social-${props.variant}`}
      aria-label="Social capital"
    >
      {SOCIAL_AXES.map((a) => {
        const info = SOCIAL_AXIS_INFO[a];
        const d = props.change?.[a];
        const label = full ? `${info.label} (${info.theme})` : info.short;
        return (
          <div key={a} class="socialbars__axis" data-axis={a}>
            <StatBar
              label={d === undefined ? label : `${label} · today ${signed(d)}`}
              value={props.values[a]}
              min={SOCIAL_MIN}
              max={SOCIAL_MAX}
              color={info.color}
              fromZero
              {...(full ? { poles: [info.low, info.high] as const } : {})}
            />
          </div>
        );
      })}
    </div>
  );
}
