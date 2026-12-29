import { buildCatppuccin, LABELS } from './catppuccin'
import { DARK_FLAVORS } from './catppuccin-palette'
import type { Accent } from './catppuccin-palette'
import type { Built } from './look'
import { buildVscode } from './vscode'

export type Theme = {
  /** How the command names it. */
  label: string
  /** The accent that `default` stands for; absent when the theme's accent is fixed. */
  defaultAccent?: Accent
  build: (accent: Accent) => Built
}

/**
 * Every theme by its id. A new theme is one entry here and its id in the `theme` options of
 * `plugin.json`; a test fails when the option is missing.
 */
export const THEMES: ReadonlyMap<string, Theme> = new Map<string, Theme>([
  ...DARK_FLAVORS.map((flavor): [string, Theme] => [
    `catppuccin-${flavor}`,
    {
      label: `Catppuccin Latte / ${LABELS[flavor]}`,
      defaultAccent: 'mauve',
      build: accent => buildCatppuccin(flavor, accent),
    },
  ]),
  ['vscode-2026', { label: 'VS Code Light / Dark 2026', build: () => buildVscode() }],
])

export const DEFAULT_THEME = 'catppuccin-mocha'
