import { expect, it } from "vitest";
import { countWords } from "./count-words";

it("counts the words", () => {
  expect(countWords("one two three")).toBe(3);
});
