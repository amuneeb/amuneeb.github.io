import { describe, expect, it } from "vitest";
import { countWords } from "./count-words";

describe("countWords", () => {
  it("counts words in ordinary text", () => {
    expect(countWords("hello")).toBe(1);
    expect(countWords("one two three")).toBe(3);
    expect(countWords("one   two")).toBe(2);
    expect(countWords("one\ttwo")).toBe(2);
    expect(countWords("one\ntwo")).toBe(2);
  });

  it("ignores extra spaces, tabs, and line breaks around and between words", () => {
    expect(countWords(" \t\none   two\t\tthree\n\nfour\r\nfive \t\n")).toBe(5);
  });

  it("returns zero for empty or whitespace-only text", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   ")).toBe(0);
    expect(countWords("\t\n ")).toBe(0);
  });
});
