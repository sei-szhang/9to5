import type { JSX } from "preact";
import type { AppServices } from "../composition-root";
import { SettingsForm } from "./SettingsForm";

/** Props for {@link SettingsScreen}. */
export interface SettingsScreenProps {
  readonly services: AppServices;
}

/** The Settings screen of the main menu. */
export function SettingsScreen({ services }: SettingsScreenProps): JSX.Element {
  return <SettingsForm services={services} className="screen screen--narrow" />;
}
