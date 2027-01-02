/**
 * What a world remembers between plays (round-3 items 15 and 23, issue #98): the best PP of
 * each scenario and when it was reached and the world's EP bank (all scenarios together) with what each
 * scenario's days have put into it (SCR-311). Runs are not saved (SCR-310). It is kept where the world's files are: in the connected
 * `content/user/<name>/.progress.json` for a world on disk, else in browser storage.
 */

export * from "./record";
export * from "./bank";
export * from "./perks";
export * from "./marks";
export * from "./store";
