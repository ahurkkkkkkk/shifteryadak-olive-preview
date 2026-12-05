// Author: @mabae / ahura
import { cp, mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const publicRoot = path.join(projectRoot, "public");
const standaloneRoot = path.join(projectRoot, ".next", "standalone");
const standalonePublicRoot = path.join(standaloneRoot, "public");

const entries = await readdir(publicRoot, { withFileTypes: true });
if (entries.length === 0) {
  throw new Error(`Public assets folder is empty: ${publicRoot}`);
}

await mkdir(standaloneRoot, { recursive: true });
await mkdir(standalonePublicRoot, { recursive: true });

for (const entry of entries) {
  await cp(
    path.join(publicRoot, entry.name),
    path.join(standalonePublicRoot, entry.name),
    { recursive: true, force: true },
  );
}

console.log(`Copied ${entries.length} public asset entries into the standalone runtime.`);
