import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { ACCENT_CHOICES, buildLook } from '../hooks/register'
import { THEMES } from '../hooks/themes'

test('every theme and accent paints on Desktop', () => {
  for (const theme of THEMES.keys()) {
    for (const accent of ACCENT_CHOICES) {
      const { problems } = buildLook({ theme, accent })
      expect(problems.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
    }
  }
})

function quiet(on: On) {
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'theme' } }))
  on('ui.status', () => ({ value: undefined }))
}

const run = async ($: Engine, args: string) =>
  (
    await $.command.run({
      command: 'themes',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    })
  ).text

// A value missing from `plugin.json`'s options counts as unset, so the default would answer here.
// The default itself needs no more: the engine refuses a manifest whose default is not an option.
for (const [theme, { label }] of THEMES) {
  test(`the config menu offers ${theme}`, { options: { theme } }, async ($, on) => {
    mock.store(on, {})
    quiet(on)
    expect(await run($, '')).toContain(label)
  })
}
for (const accent of ACCENT_CHOICES.filter(a => a !== 'default')) {
  test(`the config menu offers ${accent}`, { options: { accent } }, async ($, on) => {
    mock.store(on, {})
    quiet(on)
    expect(await run($, '')).toContain(`${accent} accent`)
  })
}

test('the command switches theme and accent, and reset goes back to the menu', async ($, on) => {
  mock.store(on, {})
  quiet(on)
  expect(await run($, '')).toContain('Mocha, mauve accent')
  expect(await run($, 'catppuccin-frappe blue')).toContain('Frappé, blue accent')
  expect(await run($, 'vscode-2026')).toContain('VS Code')
  // The accent survives a theme that has none.
  expect(await run($, 'catppuccin-macchiato')).toContain('Macchiato, blue accent')
  expect(await run($, 'default')).toContain('Macchiato, mauve accent')
  expect(await run($, 'reset')).toContain('Mocha, mauve accent')
  expect(await run($, '')).toContain('Mocha, mauve accent')
})

test('reset with an unknown word keeps the saved choice', async ($, on) => {
  mock.store(on, { theme: 'catppuccin-frappe', accent: 'blue', menu: 'catppuccin-mocha default' })
  quiet(on)
  expect(await run($, 'reset nope')).toContain('Unknown: nope')
  expect(await run($, '')).toContain('Frappé, blue accent')
})

test('a menu change wins over an older command choice and forgets it', { options: { theme: 'vscode-2026' } }, async ($, on) => {
  const saved = new Map([['theme', 'catppuccin-frappe'], ['accent', 'blue'], ['menu', 'catppuccin-mocha default']])
  on('store.get', (_, e) => ({ value: saved.get(e.key) }))
  on('store.delete', (_, e) => {
    saved.delete(e.key)
    return { value: undefined }
  })
  quiet(on)
  expect(await run($, '')).toContain('VS Code')
  // Left in the store, the choice would come back when the menu returns to `catppuccin-mocha`.
  expect([...saved.keys()]).toEqual([])
})
