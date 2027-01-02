import { useEffect, useRef } from "preact/hooks";
import type { JSX } from "preact";
import { logoUrl as logo } from "../../ui";
import { creditSections, type CreditSection } from "./credits";
import "./credits.css";

/** How fast the credits climb, in pixels a second. */
const SPEED = 40;

/**
 * The credits, climbing as a game's do (SCR-2160). Holding it stops it, scrolling moves it, and
 * it rests on the last line. With reduced motion it stands still, to be scrolled by hand.
 */
export function CreditsRoll(): JSX.Element {
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let frame = 0;
    let last: number | undefined;
    // Kept here because scrollTop is rounded, which would swallow a slow frame's step.
    let top = 0;
    const step = (now: number): void => {
      const el = box.current;
      if (el) {
        if (Math.abs(el.scrollTop - top) > 2) top = el.scrollTop;
        if (!held.current && last !== undefined) {
          top = Math.min(
            top + (SPEED * Math.min(now - last, 100)) / 1000,
            el.scrollHeight - el.clientHeight,
          );
          el.scrollTop = top;
        }
      }
      last = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  const hold = (): void => {
    held.current = true;
  };
  const release = (): void => {
    held.current = false;
  };
  return (
    <div
      ref={box}
      class="credits"
      tabIndex={0}
      onMouseDown={hold}
      onMouseUp={release}
      onMouseLeave={release}
      onTouchStart={hold}
      onTouchEnd={release}
      onTouchCancel={release}
    >
      <div class="credits__roll">
        <header class="credits__title">
          <img src={logo} alt="" width="72" height="72" />
          <p>Nine to Five</p>
        </header>
        {creditSections().map((section) => (
          <Part key={section.heading} section={section} />
        ))}
        <footer class="credits__end">
          <p>Thanks for playing</p>
          <small>MIT License · 9to5 authors</small>
        </footer>
      </div>
    </div>
  );
}

function Part({ section }: { readonly section: CreditSection }): JSX.Element {
  return (
    <section>
      <h3>{section.heading}</h3>
      {section.lines.map((line) => (
        <p key={line.what}>
          {line.href ? (
            <a href={line.href} target="_blank" rel="noreferrer">
              {line.what}
            </a>
          ) : (
            line.what
          )}
          {line.who ? <span class="credits__who">{line.who}</span> : null}
        </p>
      ))}
    </section>
  );
}
