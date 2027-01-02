/**
 * What characters and NPCs share in their visual editors: the looks, and their entries in the
 * list.
 */
import type { JSX } from "preact";
import {
  BOTTOMS,
  HEIGHTS,
  resolveLook,
  SIZES,
  TOPS,
  type PersonLook,
  type PersonLookInput,
} from "../../../core";
import { Character } from "../../../game";
import { ChoiceField, ColorField } from "./fields";

const SKIN = ["#f9dcc4", "#f1c9a5", "#e0b896", "#c68642", "#8d5524", "#5a3825"];
const CLOTHING = ["#5b6470", "#2f6fb2", "#2e8b57", "#c2403a", "#7a4fa3", "#d89a2b"];
const BOTTOM_COLORS = ["#2b2f36", "#33527a", "#7a6a55", "#8a8f98", "#5a2f2f", "#1f4d3a"];
const HAIR = ["#000000", "#3b2a20", "#6b3e26", "#a5682a", "#d9b380", "#9a9a9a"];

/** What a character wears (SCR-850). */
function ClothesFields(props: {
  readonly look: PersonLook;
  readonly disabled: boolean;
  readonly set: (key: string, value: unknown) => void;
}): JSX.Element {
  const { look, disabled, set } = props;
  return (
    <>
      <ChoiceField
        label="Top"
        options={TOPS}
        value={look.top}
        disabled={disabled}
        onChange={(v) => {
          set("top", v);
        }}
      />
      <ColorField
        label="Top color"
        value={look.clothingColor}
        swatches={CLOTHING}
        disabled={disabled}
        onChange={(v) => {
          set("clothingColor", v);
        }}
      />
      <ChoiceField
        label="Bottom"
        options={BOTTOMS}
        value={look.bottom}
        disabled={disabled || look.top === "dress"}
        onChange={(v) => {
          set("bottom", v);
        }}
      />
      <ColorField
        label="Bottom color"
        value={look.bottomColor}
        swatches={BOTTOM_COLORS}
        disabled={disabled || look.top === "dress"}
        onChange={(v) => {
          set("bottomColor", v);
        }}
      />
    </>
  );
}

/** The looks of one person, a character or an NPC. */
export function LooksFields(props: {
  readonly person: PersonLookInput | undefined;
  readonly disabled: boolean;
  readonly set: (key: string, value: unknown) => void;
}): JSX.Element {
  const { disabled, set } = props;
  const look = resolveLook(props.person);
  return (
    <>
      <h4>Looks</h4>
      <ChoiceField
        label="Height"
        options={HEIGHTS}
        value={look.height}
        disabled={disabled}
        onChange={(v) => {
          set("height", v);
        }}
      />
      <ChoiceField
        label="Size"
        options={SIZES}
        value={look.size}
        disabled={disabled}
        onChange={(v) => {
          set("size", v);
        }}
      />
      <ColorField
        label="Skin"
        value={look.skinColor}
        swatches={SKIN}
        disabled={disabled}
        onChange={(v) => {
          set("skinColor", v);
        }}
      />
      <ClothesFields look={look} disabled={disabled} set={set} />
      <ChoiceField
        label="Hair"
        options={["yes", "no"]}
        value={look.hair ? "yes" : "no"}
        disabled={disabled}
        onChange={(v) => {
          set("hair", v === "yes");
        }}
      />
      <ColorField
        label="Hair color"
        value={look.hairColor}
        swatches={HAIR}
        disabled={disabled || !look.hair}
        onChange={(v) => {
          set("hairColor", v);
        }}
      />
    </>
  );
}

/** The people of a file as entries of the list, each with their portrait. */
export function personEntries(
  people: readonly { readonly look: PersonLookInput | undefined; readonly title: string }[],
) {
  return people.map((p) => ({
    title: p.title,
    icon: <Character look={p.look} size={28} label="" />,
  }));
}
