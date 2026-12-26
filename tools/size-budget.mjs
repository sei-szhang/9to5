// Fails the build when a file exceeds its size budget (doc 02 §7). Usage: size-budget.mjs <file> <100MB>
import { statSync } from "node:fs";

const [file, budgetText = "100MB"] = process.argv.slice(2);
const match = /^(\d+(?:\.\d+)?)\s*(KB|MB)$/i.exec(budgetText);
if (!file || !match) {
  console.error("usage: size-budget.mjs <file> <N(KB|MB)>");
  process.exit(2);
}
const unit = match[2].toUpperCase() === "MB" ? 1024 * 1024 : 1024;
const budget = Number(match[1]) * unit;
const size = statSync(file).size;
const mb = (n) => (n / 1024 / 1024).toFixed(2);
if (size > budget) {
  console.error(`${file}: ${mb(size)} MB exceeds budget ${mb(budget)} MB`);
  process.exit(1);
}
console.log(`${file}: ${mb(size)} MB (budget ${mb(budget)} MB)`);
