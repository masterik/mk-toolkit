import type { ThemeSetArgs } from 'claude-code'

/** What a theme builds: the look to set, and what `makeColors` found wrong with it. */
export type Built = { look: ThemeSetArgs; problems: string[] }
