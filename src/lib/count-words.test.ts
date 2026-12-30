import { expect, it } from "vitest";
import { countWords } from "./count-words";

it("counts the words", () => {
  expect(countWords("one two three")).toBe(3);
});

it("ignores leading, trailing, and repeated spaces", () => {
  expect(countWords("  one   two  ")).toBe(2);
});

it("separates words at tabs and line breaks", () => {
  expect(countWords("one\t\ttwo\n\nthree")).toBe(3);
});

it.each(["", "   ", "\t", " \t\n", "\r\n"])(
  "counts zero words in %j",
  (text) => {
    expect(countWords(text)).toBe(0);
  },
);
