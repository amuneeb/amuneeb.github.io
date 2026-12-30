/** How many words the text has. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 1 : trimmed.split(/\s+/).length;
}
