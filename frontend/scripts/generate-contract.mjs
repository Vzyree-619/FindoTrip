import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
const temp = await mkdtemp(path.join(tmpdir(), "findotrip-generate-"));
try {
  const output = path.join(temp, "schema.d.ts");
  const result = spawnSync(
    path.resolve("node_modules/.bin/openapi-typescript"),
    ["contracts/openapi.json", "-o", output],
    { stdio: "inherit" },
  );
  if (result.error || result.status !== 0)
    throw new Error("Contract generation failed");
  const schema = await readFile(output, "utf8");
  await Promise.all([
    writeFile("app/api/schema.d.ts", schema),
    writeFile("../packages/api-client/src/schema.d.ts", schema),
  ]);
} finally {
  await rm(temp, { recursive: true, force: true });
}
