/** Public API of `ui`: design-system components, theme and UI stores (doc 02 §3). */
import "./theme.css";

export { Button, type ButtonProps, type ButtonVariant } from "./components/Button";
export { HoldButton, HOLD_MS } from "./components/HoldButton";
export { Section, type SectionProps } from "./components/Section";
export { Tabs, type TabSpec, type TabsProps } from "./components/Tabs";
export { Field, describedBy, type FieldProps } from "./components/Field";
export {
  TextInput,
  SecretInput,
  NumberInput,
  RangeInput,
  Switch,
  Segmented,
  type SegmentOption,
} from "./components/inputs";
export { StatusPill, type PillTone } from "./components/StatusPill";
export { Table, type TableColumn } from "./components/Table";
export { ProgressBar } from "./components/ProgressBar";
export { KeyValue } from "./components/KeyValue";
export { CloseButton } from "./components/CloseButton";
export { HelpMark } from "./components/HelpMark";
export { InfoTip } from "./components/InfoTip";
export { ZoomImage } from "./components/ZoomImage";
export { StatusArea } from "./components/StatusArea";
export { dismissPopover, holdPopover } from "./popover";
export { ModalHost } from "./components/ModalHost";
export { StatusStore, type Toast, type ToastKind, type TaskHandle } from "./status-store";
export { ModalStore, type ModalSpec } from "./modal-store";
export { MapLegend, type MapSymbol } from "./components/MapLegend";
/** The game's logo (doc 09 §8), as an image address. */
export { default as logoUrl } from "./brand/logo.svg";
