// Decisions and formatting for the AI builder. No network access, so it can be tested.
import { clean } from "./ai-review-lib.mjs";

/** Labels that start a build with Claude. */
export const BUILD_LABELS = ["build", "build:claude"];

/** Files the builder may never change, whatever the issue says. */
const PROTECTED =
  /^(\.github|\.claude)\/|(^|\/)(AGENTS|CLAUDE)(\.local)?\.md$/i;

const OUTCOMES = ["built", "question", "proposal"];
const TEXT_FIELDS = ["title", "message", "manual_test", "risks"];

export const branchFor = (issue) => `claude/issue-${issue}`;

/** Whether to build now, and if not, why. */
export function decideBuild({ ready, ownIssue, issueOpen, openPullRequest }) {
  if (!ready) return { build: false, reason: "the builder is not set up yet" };
  // Someone else's text could hide instructions from the owner.
  if (!ownIssue) {
    return { build: false, reason: "the owner did not write the issue" };
  }
  if (!issueOpen) return { build: false, reason: "the issue is closed" };
  if (openPullRequest) {
    return {
      build: false,
      reason: `pull request ${openPullRequest} already covers this issue`,
    };
  }
  return { build: true, reason: "ready" };
}

/** What the builder reads: the issue as it was when labelled, and the owner's comments. */
export function formatTask({ issue, comments, owner, bot }) {
  const trusted = comments.filter(({ author }) =>
    [owner, bot].includes(author),
  );
  return [
    `# Issue ${issue.number}: ${issue.title}`,
    `Labels: ${issue.labels.join(", ") || "none"}`,
    issue.body ?? "",
    ...trusted.map(
      ({ author, body }) =>
        `## Comment by ${author === owner ? "the owner" : "the pipeline"}\n\n${body}`,
    ),
  ].join("\n\n");
}

/** Checks the builder's answer. Throws if it is not in the agreed format. */
export function parseResult(text) {
  const result = JSON.parse(text);
  const valid =
    OUTCOMES.includes(result?.outcome) &&
    TEXT_FIELDS.every((field) => typeof result[field] === "string") &&
    Array.isArray(result.checked) &&
    result.checked.every((item) => typeof item === "string") &&
    result.message.trim() !== "" &&
    (result.outcome !== "built" || result.title.trim() !== "");
  if (!valid)
    throw new Error("The builder's answer is not in the agreed format.");
  return result;
}

export function protectedFiles(files) {
  return files.filter((file) => PROTECTED.test(file));
}

export function formatPullRequest({ result, issue }) {
  const checked = result.checked.map((item) => `- ${clean(item)}`);
  return {
    title: clean(result.title).replace(/\s+/g, " ").slice(0, 100),
    body: [
      `Closes #${issue}`,
      "## What changes",
      clean(result.message),
      '## How each "Done when" item was checked',
      checked.join("\n") || "Not reported.",
      "## Manual test",
      clean(result.manual_test) || "Not needed",
      "## Risks and how to undo it",
      clean(result.risks) || "Not reported.",
      "<sub>Built by Claude Code. It needs the owner's approval before it can merge.</sub>",
    ]
      .join("\n\n")
      .slice(0, 60_000),
  };
}

export function formatIssueComment({ outcome, message, runUrl }) {
  const heading = {
    question: "Claude has a question before building this",
    proposal: "Claude proposes a design before building this",
    failed: "The build did not finish",
  }[outcome];
  const next = {
    question: "Answer in a comment, then add the build label again.",
    proposal:
      "To go ahead, say so in a comment, then add the build label again. To change it, say what should be different.",
    failed: "To try again, add the build label again.",
  }[outcome];
  return `### ${heading}\n\n${clean(message)}\n\n**Next:** ${next}\n\n<sub>[Run details](${runUrl})</sub>`.slice(
    0,
    60_000,
  );
}
