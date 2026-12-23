import type { JSX } from "preact";
import type { ModalStore } from "../../ui";

/** How perks work, for a new player (SCR-1400). Short enough to read without scrolling. */
function PerkHelp({ max }: { readonly max: number }): JSX.Element {
  return (
    <div class="perk-help">
      <ul>
        <li>
          Perks make your week easier. <strong>Press an icon</strong> to see what it does in the box
          under the tree.
        </li>
        <li>
          You earn <strong>EP</strong> by playing. <strong>+</strong> enables a perk for its EP
          price. On an enabled perk the button is <strong>−</strong>, which disables it and returns
          the EP. <strong>+ All</strong> and <strong>- All</strong> do the same for every perk.
        </li>
        <li>
          Tick the box to <strong>equip</strong> an enabled perk, untick it to unequip. A green
          border shows it is equipped. You can equip one perk in each tier.
        </li>
        <li>Equipped perks start working the next time you start a run.</li>
        <li>
          Your EP pool holds up to <strong>{String(max)}</strong>, the price of every perk together.
          EP over that still counts in your run but is not saved.
        </li>
        <li>Repeating a day only adds the EP above your best for that day.</li>
      </ul>
    </div>
  );
}

/** Opens the perk help over the perk screen. */
export function openPerkHelp(modals: ModalStore, max: number): void {
  void modals.open<boolean>({
    title: "How perks work",
    dismissResult: false,
    render: () => <PerkHelp max={max} />,
  });
}
