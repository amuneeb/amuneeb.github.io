import { describe, expect, it } from "vitest";
import { addRecent } from "./recent-questions";

describe("addRecent", () => {
  it("puts the newest question first", () => {
    expect(addRecent(["a", "b"], "c")).toEqual(["c", "a", "b"]);
  });

  it("does not repeat a question", () => {
    expect(addRecent(["a", "b"], "b")).toEqual(["b", "a"]);
  });
});
