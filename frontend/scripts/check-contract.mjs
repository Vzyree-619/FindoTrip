import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
const temp = await mkdtemp(path.join(tmpdir(), "findotrip-contract-"));
try {
  const output = path.join(temp, "schema.d.ts");
  const command = path.resolve("node_modules/.bin/openapi-typescript");
  const result = spawnSync(command, ["contracts/openapi.json", "-o", output], {
    stdio: "inherit",
  });
  if (result.error || result.status !== 0)
    throw new Error("Contract generation failed; install dependencies first");
  const [generated, checkedIn, shared] = await Promise.all([
    readFile(output, "utf8"),
    readFile("app/api/schema.d.ts", "utf8"),
    readFile("../packages/api-client/src/schema.d.ts", "utf8"),
  ]);
  if (generated !== checkedIn || generated !== shared)
    throw new Error(
      "API types are stale/bootstrap. Run npm run api:generate and review the changes.",
    );
} finally {
  await rm(temp, { recursive: true, force: true });
}
