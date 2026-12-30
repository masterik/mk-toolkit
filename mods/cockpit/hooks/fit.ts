import { BAR, ICON } from './art'
import type { Segment } from './usage'

// The size of the desktop pills: large or small, the same for all. Lengths are in columns, the width of a "0".

/** Pixels in a column, a little fewer than the app has: about 8.4 in its default font. */
const COLUMN_PX = 8
export const columnsOf = (pixels: number) => pixels / COLUMN_PX
/** A pill's padding and border, and its icon. */
const FRAME = 2 + columnsOf(2 + ICON.width)
export const GAP = 0.75
/** In a small pill the bar stands for the percentage too, and takes its room. In pixels. */
const SMALL_BAR = 70
/** A longer bar says no more, in pixels. */
const MAX_BAR = 100
/** The part of the panel large usage pills take, at most. */
const USAGE_SHARE = 0.8

/** Letters that are not about as wide as a digit, by the app's default font. */
const LETTERS: Record<string, number> = { ' ': 0.4, i: 0.45, l: 0.45, I: 0.6, f: 0.55, t: 0.6, r: 0.7, e: 0.95, m: 1.5, M: 1.6, W: 1.7, '%': 1.6, '⚠': 1.8 }
/** Kept free, for a font with wider letters: the last pill must never go to a second line. */
const SLACK = 2
/** A word with the gap before it. */
const textWidth = (text: string) => [...text].reduce((sum, letter) => sum + (LETTERS[letter] ?? 1), GAP)

/** What a large pill has more than a small one, its bar aside. */
export const detailsWidth = (one: Segment) => one.details.reduce((sum, { text }) => sum + textWidth(text), 0)

/** A large pill's width: its content and the fixed padding. */
export function largeWidth(one: Segment, barWidth = BAR.width): number {
  const always = one.bar ? [one.label, one.note] : [one.value]
  const words = always.reduce((sum, word) => sum + (word ? textWidth(word) : 0), 0)
  return FRAME + words + detailsWidth(one) + (one.bar ? GAP + columnsOf(barWidth) : 0)
}

/** What stands at the other end of the line: the PR's text with its dot, or a button's width. */
export type Beside = { label: string; hasDot: boolean } | number | null

export type Fit = {
  isLarge: boolean
  /** In pixels, the same for every bar. */
  barWidth: number
}

/** Large pills where all of them fit in their part of the panel, beside the PR or the button; else small ones. */
export function fit(segments: Segment[], columns: number, beside: Beside): Fit {
  const line = columns - 2
  // Two gaps: the free space between usage and the rest has one on each side.
  let other = 0
  if (typeof beside === 'number') other = 2 + beside + SLACK
  else if (beside) other = 2 + SLACK + FRAME + textWidth(beside.label) + (beside.hasDot ? GAP + 1.5 : 0)

  const content = segments.reduce((sum, one) => sum + largeWidth(one), segments.length - 1)
  const left = Math.min(line * USAGE_SHARE, line - other) - content
  if (left < 0 || segments.length === 0) return { isLarge: false, barWidth: SMALL_BAR }
  // Only the bars take what is left: the padding is the same in every pill.
  const bars = segments.filter(one => one.bar).length
  const longer = bars === 0 ? 0 : Math.min(MAX_BAR - BAR.width, Math.floor((left / bars) * COLUMN_PX))
  return { isLarge: true, barWidth: BAR.width + longer }
}
