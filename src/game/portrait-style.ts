import { createContext } from "preact";
import type { StyleId } from "../core";

/**
 * The rendering style portraits are drawn in (SCR-1891): the play screen sets it; the main menu and
 * editor leave it unset and keep the plain drawing.
 */
export const PortraitStyle = createContext<StyleId | undefined>(undefined);
