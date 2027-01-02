// Writes a world's part of tools/worlds/network.mjs into its people bank, for a world with no
// builder.
//
//   node tools/add-network.mjs topple-and-co
import { readFileSync, writeFileSync } from "node:fs";
import { withNetwork } from "./worlds/network.mjs";

const name = process.argv[2];
if (!name) throw new Error("usage: node tools/add-network.mjs <world name>");
const path = `content/story/${name}/lib/people-bank.json`;
const bank = JSON.parse(readFileSync(path, "utf8"));
bank.people = withNetwork(name, bank.people);
writeFileSync(path, JSON.stringify(bank, null, 2) + "\n");
