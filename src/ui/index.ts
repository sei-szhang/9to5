/** Public API of `ui`: design-system components, theme and UI stores (doc 02 §3). */
import "./theme.css";
import "./lifelike.css";
import "./comic-pixel.css";
import "./storybook.css";
import "./drawn-styles.css";

export { Button } from "./components/Button";
export { HoldButton } from "./components/HoldButton";
export { Section } from "./components/Section";
export { Tabs, type TabSpec } from "./components/Tabs";
export { Field } from "./components/Field";
export {
  TextInput,
  SecretInput,
  NumberInput,
  RangeInput,
  Switch,
  Segmented,
} from "./components/inputs";
export { StatusPill, type PillTone } from "./components/StatusPill";
export { Table } from "./components/Table";

export { KeyValue } from "./components/KeyValue";
export { CloseButton } from "./components/CloseButton";
export { HelpMark } from "./components/HelpMark";
export { InfoTip } from "./components/InfoTip";
export { ZoomImage } from "./components/ZoomImage";
export { StatusArea } from "./components/StatusArea";
export { dismissPopover, holdPopover } from "./popover";
export { off, watchOff, type OffProps } from "./why";
export { ModalHost } from "./components/ModalHost";
export { StatusStore } from "./status-store";
export { ModalStore } from "./modal-store";
export { MapLegend, type MapSymbol } from "./components/MapLegend";
export { MapZoom } from "./components/MapZoom";
/** The game's logo (doc 09 §8), as an image address. */
export { default as logoUrl } from "./brand/logo.svg";
