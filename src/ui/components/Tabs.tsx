import type { ComponentChildren, JSX } from "preact";
import { useRef } from "preact/hooks";
import { nextTabIndex } from "../tab-keys";

/** One tab of {@link Tabs}. */
export interface TabSpec {
  readonly id: string;
  readonly label: string;
  /** Shows a marker on the tab, e.g. when its panel holds an invalid field. */
  readonly flagged?: boolean;
  readonly content: ComponentChildren;
}

/** Props for {@link Tabs}. */
export interface TabsProps {
  /** Accessible name of the tab list. */
  readonly label: string;
  readonly tabs: readonly TabSpec[];
  readonly selected: string;
  readonly onSelect: (id: string) => void;
}

/**
 * WAI-ARIA tabs with automatic activation (arrow keys, Home, End). Every panel stays mounted and
 * hidden panels are `hidden`, so unsaved form state in other tabs is kept.
 */
export function Tabs({ label, tabs, selected, onSelect }: TabsProps): JSX.Element {
  const listRef = useRef<HTMLDivElement>(null);
  const current = Math.max(
    0,
    tabs.findIndex((t) => t.id === selected),
  );
  const focusTab = (index: number): void => {
    const tab = tabs[index];
    if (!tab) return;
    onSelect(tab.id);
    listRef.current?.querySelector<HTMLButtonElement>(`#tab-${tab.id}`)?.focus();
  };
  return (
    <div class="ui-tabs">
      <div
        class="ui-tabs__list"
        role="tablist"
        aria-label={label}
        ref={listRef}
        onKeyDown={(e) => {
          const next = nextTabIndex(e.key, current, tabs.length);
          if (next === undefined) return;
          e.preventDefault();
          focusTab(next);
        }}
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            class="ui-tabs__tab"
            aria-selected={index === current}
            aria-controls={`tabpanel-${tab.id}`}
            tabIndex={index === current ? 0 : -1}
            onClick={() => {
              onSelect(tab.id);
            }}
          >
            {tab.label}
            {tab.flagged ? (
              <span class="ui-tabs__flag" aria-label="(has a problem)">
                •
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`tabpanel-${tab.id}`}
          class="ui-tabs__panel"
          aria-labelledby={`tab-${tab.id}`}
          hidden={index !== current}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
