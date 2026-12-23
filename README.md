# amuneeb.github.io

Personal portfolio of **Muneeb Abbasi** — Principal AI Engineer.

Live at **[amuneeb.github.io](https://amuneeb.github.io)**.

## Stack

- [Next.js](https://nextjs.org) (App Router, static export)
- [Tailwind CSS](https://tailwindcss.com) v4 with project design tokens
- Deployed to GitHub Pages via GitHub Actions on every push to `main`

## Architecture

| Path                                    | Responsibility                                                                                                                                                                                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/data/profile.ts`                   | All site content (typed). Editing the site means editing this file.                                                                                                                                                                                 |
| `src/data/corpus.ts`                    | Retrieval corpus for "Ask about my experience", derived from `profile.ts`.                                                                                                                                                                          |
| `src/lib/retrieval.ts`                  | Client-side BM25 retrieval (unit-tested; `npm test`).                                                                                                                                                                                               |
| `src/config/site.ts`                    | Site-level configuration (URL, metadata).                                                                                                                                                                                                           |
| `src/components/ui/`                    | Reusable primitives (`ButtonLink`, `InlineLink`, `ExternalLink`, `ImageLightbox`) — the single source of link/button styling.                                                                                                                       |
| `src/components/`                       | Section components (`ProjectCard`, `ExperienceItem`, `SkillGroup`, `SectionHeading`, `AskExperience`).                                                                                                                                              |
| `src/app/`                              | App Router layout, page composition, and global styles. Accent design tokens live in `globals.css`.                                                                                                                                                 |
| `e2e/`                                  | Browser tests, run against the built site on desktop and phone sizes.                                                                                                                                                                               |
| `.github/workflows/checks.yml`          | CI: lint, types, format, unit tests, build, and browser tests on every pull request.                                                                                                                                                                |
| `.github/workflows/ai-build.yml`        | Claude builds an issue the owner wrote when the owner adds the `build` label, and the pipeline opens a pull request. Commenting `/fix` and what to change on that pull request makes Claude update it. The instructions are in `.github/ai-build/`. |
| `.github/workflows/ai-review.yml`       | Claude reviews pull requests that Codex wrote, after their checks pass. Codex can review the others the same way if an `OPENAI_API_KEY` is added. The prompt is in `.github/ai-review/`.                                                            |
| `.github/workflows/monitor.yml`         | Checks the live site every half hour and each release when it ends. A problem opens an issue, which closes itself when the problem is gone.                                                                                                         |
| `.github/workflows/sensitive-files.yml` | Labels pull requests that touch files listed in `.github/sensitive-paths.txt`.                                                                                                                                                                      |
| `.github/workflows/deploy.yml`          | On every merge: reruns the checks, releases, tests the live site, and restores the previous version if those tests fail.                                                                                                                            |
| `.github/workflows/release.yml`         | Builds and publishes one commit. Used by `deploy.yml`.                                                                                                                                                                                              |

## Conventions

- Content never lives in components; components never hard-code copy or URLs.
- The accent color is defined once as `accent-*` design tokens in `globals.css`.
- Accessibility is a requirement: semantic landmarks, skip link, labelled sections and lists, screen-reader announcements for new-tab links, visible focus states, WCAG-AA contrast, and reduced-motion support.

## Making changes

Every change starts as an issue and reaches `main` through a pull request. Changes that need a new service, database, or major refactor start with a design in `docs/decisions/`. Rules for AI agents are in `AGENTS.md`.

## Development

```bash
npm install
npm run dev
```

Before committing:

```bash
npm run lint
npm run typecheck
npm run format:check
npm test
```

## Build

```bash
npm run build
```

Outputs a fully static site to `out/`.

## Browser tests

```bash
npx playwright install chromium   # once, or set PLAYWRIGHT_CHANNEL=chrome to use installed Chrome
npm run build
npm run test:e2e
```

Set `BASE_URL` to test a deployed site instead of `out/`.

## Undoing a release

A release that fails its live tests is undone automatically. To go back by hand:

1. Open **Actions**, then **Deploy to GitHub Pages**, and open the latest run. Its summary shows the commit that was live before.
2. Go back, choose **Run workflow**, paste that commit ID, and run it.
3. Revert the bad change with a pull request, or the next merge will release it again.

The commit now live is at [`/version.txt`](https://amuneeb.github.io/version.txt).
