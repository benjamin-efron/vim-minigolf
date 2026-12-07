# Vim Minigolf

Practice Vim by editing text in as few keystrokes as you can. Runs entirely in the
browser (React + Vite, CodeMirror 6 with [codemirror-vim](https://github.com/replit/codemirror-vim));
progress is saved in localStorage.

```sh
npm install
npm run dev        # play locally
npm run check      # everything CI checks: types, lint, unit tests, levels
npm test           # unit tests (Vitest); npm run test:watch to rerun on save
npm run validate   # check every level (add -- --vim to cross-check in real Vim)
npm run build      # typecheck + production build
npm run screenshots  # screenshot the built app with Playwright (needs `npx playwright install chromium` once)
```

## What's in it

- **Skill Ladder**: 20 numbered stages, one concept each, from `h j k l` up to macros.
  Each level is a short rep. The home page's Continue button picks up at your first unsolved level.
- **Courses**: longer, realistic edits that combine several skills.
- **Drills**: the original short warm-ups by topic.

## Checks on every pull request

`.github/workflows/checks.yml` runs four jobs on each PR, each shown as its own check:

- **Types and build**: `tsc -b`, then a production build.
- **Lint**: oxlint.
- **Unit tests**: Vitest. Tests sit next to the code they cover (`src/**/*.test.ts(x)`,
  `scripts/*.test.mjs`) and run in jsdom, so they can render pages and drive the real editor.
- **Level check**: `npm run validate -- --vim` (see below).

Failures show up as annotations on the offending line in the PR's "Files changed" tab, and
each job's run page has a short summary. Browser screenshots are a separate workflow
(`pr-screenshots.yml`).

## Adding levels

Levels live in `src/data/challenges/*.json`. Ladder stages are listed in
`src/data/ladder.json`, and each stage's levels are in `ladder-NN-<slug>.json`.

```json
{
  "id": "ladder-04-01",
  "title": "Next word",
  "description": "Add \"quick \" before brown.",
  "category": "ladder-04-words",
  "difficulty": "easy",
  "startText": "the brown fox",
  "endText": "the quick brown fox",
  "parKeystrokes": 8,
  "parSolution": "wiquick ",
  "hint": "w jumps to the start of the next word. Then i inserts before it.",
  "techniques": [{ "id": "word-forward", "label": "Word forward", "pattern": "w", "example": "w - jump to the next word start" }]
}
```

- `parSolution` is written in Vim key notation (`<Esc>`, `<CR>`, `<C-v>`, ...). A level is won the
  moment the text matches, so a solution never ends with `<Esc>` unless the text only changes on it.
- `npm run validate` checks every file against the rules in `scripts/level-checks.mjs`
  (required fields, unique ids, a level's `category` matches its file name, ladder ids numbered
  `ladder-NN-MM` in order, ladder levels have a `parSolution`, hint and technique, every stage
  in `ladder.json` has a file) and replays every `parSolution` in the same editor engine the app uses (headless,
  through jsdom) and fails if it doesn't reach `endText` in exactly `parKeystrokes` keys.
- `techniques[].pattern` is a regex tested against the player's keys, for the post-solve checklist.

## PR screenshots

Every pull request gets a comment with desktop screenshots of the app, taken by Playwright. The workflow (`.github/workflows/pr-screenshots.yml`) screenshots both
the PR and its base branch and compares them file by file: changed and new screens are shown first,
with the old version under "Before", and unchanged ones are folded away. The comment is updated on
every push, so there is only ever one.

- The screens are listed in `e2e/screenshots.spec.ts`. Add an entry there to cover a new page or
  state; its `name` becomes the file name that the comparison matches on.
- A screen fails if it can't reach its state or the page logs a console error. The comment then
  lists that screen first, with the reason and a screenshot of the page as it was, and the check
  goes red.
- Images are pushed to the `pr-screenshots` branch (one `pr-N` folder per open PR, removed when the
  PR closes) so the comment can show them inline, including in the GitHub mobile app. They're also
  attached to each workflow run as an artifact.
- Run it locally with `npm run build && npm run screenshots`; images land in `screenshots/`.
