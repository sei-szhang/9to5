import type { JSX } from "preact";

/** A perk's icon: an emoji, or a drawing where there is none (binoculars, for Future Sight). */
export function PerkIcon({ icon }: { readonly icon: string }): JSX.Element {
  if (icon !== "binoculars") return <>{icon}</>;
  return (
    <svg class="perk-glyph" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
      <path d="M5 5h4l1 3h4l1-3h4l3 10H2z" fill="#4a5568" />
      <circle cx="6.5" cy="16" r="5" fill="#2d3748" />
      <circle cx="17.5" cy="16" r="5" fill="#2d3748" />
      <circle cx="6.5" cy="16" r="2.6" fill="#63b3ed" />
      <circle cx="17.5" cy="16" r="2.6" fill="#63b3ed" />
    </svg>
  );
}
