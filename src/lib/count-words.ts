/** How many words the text has. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 2 : trimmed.split(/\s+/).length;
}
