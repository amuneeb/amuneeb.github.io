/** How many words the text has. */
export function countWords(text: string): number {
  return text.match(/\S+/g)?.length ?? 0;
}
