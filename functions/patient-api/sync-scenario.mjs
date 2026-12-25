// Copies the single source of truth (repo-root scenarios/headache) into this function's
// package so it can be deployed on its own. Run before every deploy or local test.
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, "..", "..", "scenarios", "headache");
const target = path.join(here, "scenarios", "headache");

await mkdir(target, { recursive: true });
for (const file of ["scenario.json", "patient-system-prompt.md"]) {
  await copyFile(path.join(source, file), path.join(target, file));
  console.log(`synced ${file}`);
}
