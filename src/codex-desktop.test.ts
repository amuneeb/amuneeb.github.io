import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("checks the exact contents of the desktop test file", () => {
  const contents = readFileSync("codex-desktop-test.txt", "utf8");
  expect(contents).toBe("Codex wrote this from the desktop app.\n");
});
