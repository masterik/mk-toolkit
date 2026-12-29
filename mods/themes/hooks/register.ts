import type { EngineInterface, Register } from 'claude-code'

import { ACCENTS } from './catppuccin-palette'
import type { Accent } from './catppuccin-palette'
import type { Built } from './look'
import { DEFAULT_THEME, THEMES } from './themes'
import type { Theme } from './themes'

/** `default` is the theme's own accent. */
type AccentChoice = Accent | 'default'
type Choice = { theme: string; accent: AccentChoice }

export const ACCENT_CHOICES: readonly AccentChoice[] = ['default', ...ACCENTS]

function isTheme(v: unknown): v is string {
  return typeof v === 'string' && THEMES.has(v)
}
function isAccent(v: unknown): v is AccentChoice {
  return typeof v === 'string' && (ACCENT_CHOICES as readonly string[]).includes(v)
}

function themeOf(choice: Choice): Theme {
  const theme = THEMES.get(choice.theme)
  if (theme === undefined) throw new Error(`no theme ${choice.theme}`)
  return theme
}

function accentOf(theme: Theme, choice: Choice): Accent {
  return choice.accent === 'default' ? (theme.defaultAccent ?? 'mauve') : choice.accent
}

export function buildLook(choice: Choice): Built {
  const theme = themeOf(choice)
  return theme.build(accentOf(theme, choice))
}

function describe(choice: Choice): string {
  const theme = themeOf(choice)
  return theme.defaultAccent === undefined
    ? `${theme.label}. Its accent is fixed.`
    : `${theme.label}, ${accentOf(theme, choice)} accent.`
}

const menuKey = (menu: Choice) => `${menu.theme} ${menu.accent}`

async function forget($: EngineInterface): Promise<void> {
  await $.store.delete('menu')
  await $.store.delete('theme')
  await $.store.delete('accent')
}

/**
 * The latest change wins: a /themes choice is stored with the config menu's values at that time, and
 * stands until those values change or `/themes reset`.
 */
async function current($: EngineInterface, menu: Choice): Promise<Choice> {
  const saved = await $.store.get('menu')
  if (saved !== menuKey(menu)) {
    // Forgotten, not skipped: the menu going back to those values must not bring the choice back.
    if (saved !== undefined) await forget($)
    return menu
  }
  const theme = await $.store.get('theme')
  const accent = await $.store.get('accent')
  return {
    theme: isTheme(theme) ? theme : menu.theme,
    accent: isAccent(accent) ? accent : menu.accent,
  }
}

async function apply($: EngineInterface, choice: Choice): Promise<void> {
  const { look, problems } = buildLook(choice)
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }
  let set
  try {
    set = await $.theme.set(look)
  } catch (error) {
    // A build that takes no backdrop: the colors alone.
    $.ui.log(String(error))
    set = await $.theme.set({ colors: look.colors })
  }
  // Clears a reason left from an earlier set once the theme draws.
  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = (on, options) => {
  const menu: Choice = {
    theme: isTheme(options.theme) ? options.theme : DEFAULT_THEME,
    accent: isAccent(options.accent) ? options.accent : 'default',
  }

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'themes',
      description: 'Switch the color theme: /themes [theme] [accent] · reset · list',
    })
    await apply($, await current($, menu))
    return next(e)
  })

  // A session can start before any app attaches; set the look again once one that draws it joins.
  on('session.attach', async ($, e, next) => {
    const result = await next(e)
    if (e.surface === 'desktop' || e.surface === 'mobile') {
      await apply($, await current($, menu))
    }
    return result
  })

  on('command.run', { command: 'themes' }, async ($, e) => {
    const words = e.args.toLowerCase().split(/\s+/).filter(Boolean)

    if (words[0] === 'list') {
      return {
        text: `Themes: ${[...THEMES.keys()].join(', ')}. Accents (Catppuccin only): ${ACCENT_CHOICES.join(', ')}.`,
      }
    }
    const bad = words.filter(w => w !== 'reset' && !isTheme(w) && !isAccent(w))
    if (bad.length > 0) {
      return { text: `Unknown: ${bad.join(', ')}. Try /themes list.` }
    }

    const theme = words.find(isTheme)
    const accent = words.find(isAccent)
    const from = words.includes('reset') ? menu : await current($, menu)
    const now: Choice = { theme: theme ?? from.theme, accent: accent ?? from.accent }
    if (theme !== undefined || accent !== undefined) {
      await $.store.set('theme', now.theme)
      await $.store.set('accent', now.accent)
      await $.store.set('menu', menuKey(menu))
    } else if (words.includes('reset')) {
      await forget($)
    }

    await apply($, now)
    return { text: describe(now) }
  })
}
