import { readFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

/**
 * Takes one full-page screenshot per screen, per project (desktop and mobile), into
 * SCREENSHOT_DIR (default ./screenshots). The PR workflow posts them on the pull request.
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

for (const screen of screens) {
  test(screen.name, async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto(screen.path)
    await screen.ready(page)
    if (screen.act) await screen.act(page)

    mkdirSync(outDir, { recursive: true })
    await page.screenshot({
      path: path.join(outDir, `${testInfo.project.name}-${screen.name}.png`),
      fullPage: true,
      animations: 'disabled',
      caret: 'hide',
    })

    expect(errors, 'errors in the browser console').toEqual([])
  })
}
