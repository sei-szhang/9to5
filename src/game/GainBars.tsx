import type { JSX } from "preact";
import { awardTotals, signed, SOCIAL_AXES, SOCIAL_AXIS_INFO, type SocialAward } from "../workweek";

/** The smallest total a full half bar stands for, so that a first small gain looks small. */
const FULL_BAR = 20;

/**
 * What the talks with one colleague have added up to (SCR-1560): a bar for each social capital,
 * from the middle to the right for a gain and to the left for a loss, with its number. Nothing is
 * drawn before the first award.
 */
export function GainBars(props: { readonly rolls: readonly SocialAward[] }): JSX.Element | null {
  const total = awardTotals(props.rolls)[0]?.scores;
  if (!total) return null;
  const full = Math.max(FULL_BAR, ...SOCIAL_AXES.map((a) => Math.abs(total[a])));
  return (
    <div class="ww-gains" data-testid="social-gains">
      <strong>Gains</strong>
      {SOCIAL_AXES.map((a) => {
        const v = total[a];
        const width = (Math.abs(v) / full) * 50;
        return (
          <div key={a} class="ww-gains__row" data-axis={a}>
            <span>{SOCIAL_AXIS_INFO[a].label}</span>
            <span class="ww-gains__track" aria-hidden="true">
              <span
                class="ww-gains__fill"
                style={{
                  left: `${String(v < 0 ? 50 - width : 50)}%`,
                  width: `${String(width)}%`,
                  background: SOCIAL_AXIS_INFO[a].color,
                }}
              />
            </span>
            <strong class="ww-gains__num">{signed(v)}</strong>
          </div>
        );
      })}
    </div>
  );
}
