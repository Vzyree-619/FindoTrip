import assert from "node:assert/strict";
import { test } from "node:test";
import { readBackendOrigin } from "../server/config.mjs";

test("server-controlled backend config normalizes origins", () => {
  assert.equal(readBackendOrigin(), "http://127.0.0.1:4000");
  assert.equal(
    readBackendOrigin("https://api.example.test/"),
    "https://api.example.test",
  );
});

test("invalid config never echoes credentials in errors", () => {
  for (const value of [
    "not-an-origin",
    "file:///private",
    "https://private:secret@example.test",
    "https://example.test/path",
    "https://example.test/?target=private",
    "https://example.test/#fragment",
  ]) {
    assert.throws(
      () => readBackendOrigin(value),
      (error) => {
        assert(error instanceof Error);
        assert(!error.message.includes("secret"));
        return true;
      },
    );
  }
});
