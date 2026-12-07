# Vim Minigolf

Practice Vim by editing text in as few keystrokes as you can. Runs entirely in the
browser (React + Vite, CodeMirror 6 with [codemirror-vim](https://github.com/replit/codemirror-vim));
progress is saved in localStorage.

```sh
npm install
npm run dev        # play locally
npm run validate   # check every level (add -- --vim to cross-check in real Vim)
npm run build      # typecheck + production build
```

## What's in it

- **Skill Ladder**: 20 numbered stages, one concept each, from `h j k l` up to macros.
  Each level is a short rep. The home page's Continue button picks up at your first unsolved level.
- **Courses**: longer, realistic edits that combine several skills.
- **Drills**: the original short warm-ups by topic.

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
- `npm run validate` replays every `parSolution` in the same editor engine the app uses (headless,
  through jsdom) and fails if it doesn't reach `endText` in exactly `parKeystrokes` keys.
- `techniques[].pattern` is a regex tested against the player's keys, for the post-solve checklist.
