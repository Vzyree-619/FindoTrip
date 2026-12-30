import { ESLint } from "eslint";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: fileURLToPath(
    new URL("../eslint.config.mjs", import.meta.url),
  ),
});
const results = await eslint.lintFiles([
  "packages/api-client/src/index.ts",
  "packages/api-client/src/validation/*.ts",
]);
const formatted = (await eslint.loadFormatter("stylish")).format(results);
if (formatted) console.log(formatted);
if (results.some((result) => result.errorCount || result.warningCount))
  process.exitCode = 1;
