/** The visitor's recent questions, kept only in their own browser. */

const STORAGE_KEY = "recent-questions";
/** How many of the newest questions to keep. */
export const MAX_RECENT = 5;

/** Adds a question to the front of the list, without repeats. */
export function addRecent(
  recent: readonly string[],
  question: string,
): string[] {
  const next = [question, ...recent.filter((item) => item !== question)];
  return next.slice(-MAX_RECENT);
}

export function loadRecent(): string[] {
  try {
    const saved: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(saved)
      ? saved.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveRecent(recent: readonly string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recent));
  } catch {
    // Storage can be full or blocked; the list is only a convenience.
  }
}
