import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

/**
 * Takes one full-page desktop screenshot per screen into SCREENSHOT_DIR (default
 * ./screenshots). The PR workflow posts them on the pull request.
 *
 * When a screen fails, it writes <name>.failed.png (the page as it was) and
 * <name>.failed.txt (a short reason) instead, so the PR comment can say what went wrong.
 *
 * To add a screen, add an entry to `screens`. Its name becomes the file name, so keep
 * names stable: the PR comment compares files by name against the base branch.
 */

interface Level {
  id: string
  title: string
  category: string
  endText: string
  parSolution?: string
}

function readLevels(file: string): Level[] {
  return JSON.parse(readFileSync(path.join('src/data/challenges', file), 'utf8'))
}

// A short ladder level with a par solution, so the "solved" screen can replay it.
const ladderLevel = readLevels('ladder-04-words.json')[0]
const courseLevel = readLevels('fill-the-template.json')[0]

interface Screen {
  name: string
  path: string
  /** Something that must be visible before the screenshot is taken. */
  ready: (page: Page) => Promise<void>
  /** Optional interaction after the page is ready. */
  act?: (page: Page) => Promise<void>
}

const heading = (text: string) => async (page: Page) => {
  await expect(page.getByRole('heading', { level: 1, name: text })).toBeVisible()
}

const screens: Screen[] = [
  { name: 'home', path: '/', ready: async (page) => expect(page.locator('.page')).toBeVisible() },
  {
    name: 'ladder-stage',
    path: `/category/${ladderLevel.category}`,
    ready: async (page) => expect(page.locator('.page h1')).toBeVisible(),
  },
  { name: 'level', path: `/challenge/${ladderLevel.id}`, ready: heading(ladderLevel.title) },
  {
    name: 'level-solved',
    path: `/challenge/${ladderLevel.id}`,
    ready: heading(ladderLevel.title),
    act: async (page) => {
      // Focus rather than click: a click would move the cursor to wherever it landed,
      // and the par solution assumes the level's starting cursor position.
      const editor = page.locator('.cm-content')
      await editor.focus()
      await typeVimKeys(page, ladderLevel.parSolution ?? '')
      await expect(editor, 'editor text after replaying the par solution').toHaveText(ladderLevel.endText)
      await expect(page.locator('.win-banner')).toBeVisible()
    },
  },
  { name: 'course-level', path: `/challenge/${courseLevel.id}`, ready: heading(courseLevel.title) },
  { name: 'import', path: '/import', ready: async (page) => expect(page.locator('.page h1')).toBeVisible() },
]

/** Splits vim key notation ("ciwfoo<Esc>") into Playwright key presses. */
function vimKeysToPresses(keys: string): string[] {
  const named: Record<string, string> = {
    '<Esc>': 'Escape',
    '<CR>': 'Enter',
    '<BS>': 'Backspace',
    '<Tab>': 'Tab',
    '<Space>': 'Space',
    '<lt>': '<',
  }
  const out: string[] = []
  for (let i = 0; i < keys.length; i++) {
    const m = keys[i] === '<' ? /^<(Esc|CR|BS|Tab|Space|lt|C-[a-z])>/.exec(keys.slice(i)) : null
    if (m) {
      out.push(named[m[0]] ?? `Control+${m[1].slice(2)}`)
      i += m[0].length - 1
    } else {
      out.push(keys[i] === ' ' ? 'Space' : keys[i])
    }
  }
  return out
}

async function typeVimKeys(page: Page, keys: string) {
  for (const key of vimKeysToPresses(keys)) {
    await page.keyboard.press(key)
  }
}

const outDir = process.env.SCREENSHOT_DIR ?? 'screenshots'

const shot = (page: Page, file: string) =>
  page.screenshot({ path: path.join(outDir, file), fullPage: true, animations: 'disabled', caret: 'hide' })

// Playwright's error messages carry terminal colour codes; the PR comment wants plain text.
// eslint-disable-next-line no-control-regex
const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '')

/** The first few meaningful lines of an error, e.g. the failed assertion and what it expected. */
function shortReason(err: unknown): string {
  const message = stripAnsi(err instanceof Error ? err.message : String(err))
  return message
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() && !line.trim().startsWith('Call log') && !line.trim().startsWith('- '))
    .slice(0, 6)
    .join('\n')
}

for (const screen of screens) {
  test(screen.name, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    mkdirSync(outDir, { recursive: true })

    try {
      await page.goto(screen.path)
      await screen.ready(page)
      if (screen.act) await screen.act(page)
      await shot(page, `${screen.name}.png`)
      expect(errors, 'errors in the browser console').toEqual([])
    } catch (err) {
      writeFileSync(path.join(outDir, `${screen.name}.failed.txt`), shortReason(err) + '\n')
      await shot(page, `${screen.name}.failed.png`).catch(() => {})
      throw err
    }
  })
}
