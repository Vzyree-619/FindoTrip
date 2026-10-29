import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const source =
  process.env.BACKEND_OPENAPI_PATH ||
  path.resolve(root, "../../Findo Trip Backend/contracts/openapi.json");
const body = await readFile(source, "utf8");
const document = JSON.parse(body);
if (!document.openapi || document.info?.title !== "FindoTrip API")
  throw new Error("Invalid FindoTrip OpenAPI source");
await writeFile(path.join(root, "contracts/openapi.json"), body);
console.log(
  "Imported backend contract. Run npm run api:generate, then review and commit both files.",
);
