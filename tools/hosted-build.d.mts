import type { Plugin } from "vite";

/** JSON without its line breaks and indents; text that is not JSON stays as it is. */
export function minifyJson(text: string): string;

/** The plugins of the hosted build (SCR-2550). */
export function hosted(): Plugin[];
