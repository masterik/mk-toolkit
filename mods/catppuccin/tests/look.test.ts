import { expect, mock, test } from 'claude-code/testing'

import { buildLook } from '../hooks/register'
import { ACCENTS, DARK_FLAVORS } from '../hooks/palette'

test('every flavor and accent paints on Desktop', () => {
  for (const flavor of DARK_FLAVORS) {
    for (const accent of ACCENTS) {
      const { problems } = buildLook(flavor, accent)
      expect(problems.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
    }
  }
})

test('reset with an unknown word keeps the saved choice', async ($, on) => {
  mock.store(on, { flavor: 'frappe', accent: 'blue' })
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'theme' } }))
  on('ui.status', () => ({ value: undefined }))
  const run = (args: string) =>
    $.command.run({
      command: 'catppuccin',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    })

  expect((await run('reset nope')).text).toContain('Unknown: nope')
  expect((await run('')).text).toContain('Frappé by night, blue accent')
  expect((await run('reset')).text).toContain('Mocha by night, mauve accent')
})
