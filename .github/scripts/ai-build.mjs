// Runs the AI build steps that talk to GitHub. Usage: node ai-build.mjs prepare|task|collect|publish
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import {
  branchFor,
  BUILD_LABELS,
  decideBuild,
  formatIssueComment,
  formatPullRequest,
  formatTask,
  parseResult,
  protectedFiles,
} from "./ai-build-lib.mjs";

const { env } = process;
const repo = env.GH_REPO;
const owner = repo.split("/")[0];
const PATCH = "build-output/changes.patch";

function run(command, args) {
  return execFileSync(command, args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}
const gh = (...args) => run("gh", args);
const git = (...args) => run("git", args);
const readEvent = () => JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));

function output(values) {
  for (const [name, value] of Object.entries(values)) {
    appendFileSync(env.GITHUB_OUTPUT, `${name}=${value}\n`);
  }
}

function openPullRequest(issue) {
  const head = `${owner}:${branchFor(issue)}`;
  return JSON.parse(gh("api", `repos/${repo}/pulls?state=open&head=${head}`))[0]
    ?.number;
}

/** Decides whether to build. */
function prepare() {
  const { issue } = readEvent();
  const { build, reason } = decideBuild({
    ready: env.READY === "true",
    ownIssue: issue.user.login === owner,
    issueOpen: issue.state === "open",
    openPullRequest: openPullRequest(issue.number),
  });
  console.log(
    `Issue ${issue.number}: ${build ? "build" : "skip"} (${reason}).`,
  );
  output({ build });
}

/** Writes the task the builder reads. The body is from the moment the label was added. */
function task() {
  const { issue } = readEvent();
  const comments = JSON.parse(
    gh(
      ...["api", "--paginate", "--slurp"],
      `repos/${repo}/issues/${issue.number}/comments?per_page=100`,
    ),
  )
    .flat()
    .map(({ user, body }) => ({ author: user?.login, body: body ?? "" }));
  mkdirSync(".pipeline", { recursive: true });
  writeFileSync(
    ".pipeline/issue.md",
    formatTask({
      issue: { ...issue, labels: issue.labels.map(({ name }) => name) },
      comments,
      owner,
      bot: `${env.APP_SLUG}[bot]`,
    }),
  );
  const schema = JSON.parse(
    readFileSync(".github/ai-build/result.schema.json", "utf8"),
  );
  output({ schema: JSON.stringify(schema) });
}

/** Saves the builder's changes and answer for the publish job. */
function collect() {
  rmSync(".pipeline", { recursive: true, force: true });
  git("add", "--all");
  mkdirSync("build-output", { recursive: true });
  writeFileSync(
    PATCH,
    git(
      ...["diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"],
      env.GITHUB_SHA,
    ),
  );
  writeFileSync("build-output/result.json", env.RESULT ?? "");
}

function finishIssue(issue, comment) {
  for (const label of [...BUILD_LABELS, "needs-owner"]) {
    try {
      gh("issue", "edit", String(issue), "--remove-label", label);
    } catch {
      // The label may not be on the issue.
    }
  }
  if (!comment) return;
  writeFileSync(
    "comment.md",
    formatIssueComment({ ...comment, runUrl: env.RUN_URL }),
  );
  gh("issue", "comment", String(issue), "--body-file", "comment.md");
  gh("issue", "edit", String(issue), "--add-label", "needs-owner");
}

/** Applies the changes to a clean copy of main and opens the pull request. */
function openPull(issue, result) {
  if (!existsSync(PATCH) || readFileSync(PATCH, "utf8").trim() === "") {
    throw new Error("Claude reported a finished build but changed nothing.");
  }
  git("apply", "--index", "--binary", PATCH);
  // --no-renames, so that moving a protected file away is seen too.
  const files = git("diff", "--cached", "--name-only", "--no-renames", "-z")
    .split("\0")
    .filter(Boolean);
  const refused = protectedFiles(files);
  if (refused.length > 0) {
    throw new Error(
      `The change touches files only the owner may change: ${refused.join(", ")}.`,
    );
  }

  const bot = `${env.APP_SLUG}[bot]`;
  const { id } = JSON.parse(gh("api", `users/${encodeURIComponent(bot)}`));
  const { title, body } = formatPullRequest({ result, issue: issue.number });
  const branch = branchFor(issue.number);
  git("switch", "-c", branch);
  git(
    ...["-c", `user.name=${bot}`],
    ...["-c", `user.email=${id}+${bot}@users.noreply.github.com`],
    ...["commit", "-q", "-m", title, "-m", `Closes #${issue.number}`],
  );
  // Any earlier branch for this issue has no open pull request; prepare checked.
  git(
    ...[
      "-c",
      "credential.helper=",
      "-c",
      "credential.helper=!gh auth git-credential",
    ],
    ...[
      "push",
      "--force",
      `https://github.com/${repo}.git`,
      `HEAD:refs/heads/${branch}`,
    ],
  );
  writeFileSync("body.md", body);
  const labels = ["author:claude"];
  if (issue.labels.some(({ name }) => name === "needs-manual-test")) {
    labels.push("needs-manual-test");
  }
  const url = gh(
    ...["pr", "create", "--base", "main", "--head", branch],
    ...["--title", title, "--body-file", "body.md"],
    ...labels.flatMap((label) => ["--label", label]),
  );
  console.log(`Opened ${url.trim()}`);
}

function publish() {
  const { issue } = readEvent();
  try {
    if (env.BUILD_RESULT !== "success") {
      throw new Error("Claude stopped before finishing. The run shows why.");
    }
    const result = parseResult(
      readFileSync("build-output/result.json", "utf8"),
    );
    if (result.outcome === "built") {
      openPull(issue, result);
      finishIssue(issue.number);
    } else {
      finishIssue(issue.number, result);
    }
  } catch (error) {
    finishIssue(issue.number, { outcome: "failed", message: error.message });
    throw error;
  }
}

const steps = { prepare, task, collect, publish };
steps[process.argv[2]]();
