import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("frontend declares all 18 module screens", () => {
  const source = readFileSync(new URL("../lib/modules.ts", import.meta.url), "utf8");
  const count = (source.match(/slug:/g) ?? []).length;
  assert.equal(count, 18);
});

test("frontend stays local API by default", () => {
  const source = readFileSync(new URL("../lib/api.ts", import.meta.url), "utf8");
  assert.match(source, /127\.0\.0\.1:8000/);
});

