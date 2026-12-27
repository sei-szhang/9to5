import type { PerksConfig, World, WorldFiles } from "../../src/workweek";

const PERKS: PerksConfig = { format: "9to5-perks", version: 1, id: "paying", enabled: true };

/**
 * The world's files with perks on, so that its runs pay EP (SCR-1962): the small test worlds sell
 * none, and the tests of what EP is paid for still need it paid.
 */
export const payingFiles = (files: WorldFiles): WorldFiles => ({
  ...files,
  perks: files.perks ?? PERKS,
});

/** A loaded world whose runs pay EP. */
export const paying = (world: World): World => ({ ...world, files: payingFiles(world.files) });
