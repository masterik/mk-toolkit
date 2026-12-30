import { BAR } from './art'
import type { Segment } from './usage'

// The size of the desktop pills: large or small, the same for all. Lengths are in columns, the width of a
// "0": letters are narrower on average, so a line that fits by this count fits on the screen.

/** A pill's padding and border, and its icon. */
const FRAME = 2.5 + 2.25
export const GAP = 0.75
/** Fewer pixels than a column has: a bar must never push the last pill to a second line. */
const COLUMN_PX = 7
/** In a small pill the bar stands for the percentage too, and takes its room. In pixels. */
const SMALL_BAR = 70
/** A longer bar says no more, in pixels. */
const MAX_BAR = 100
/** The part of the panel large usage pills take, at most. */
const USAGE_SHARE = 0.8

const textWidth = (text: string) => GAP + text.length

/** A large pill's width: its content and the fixed padding. */
export function largeWidth(one: Segment, barWidth = BAR.width): number {
  const always = one.bar ? [one.label, one.note] : [one.value]
  const words = [...always.filter(word => word !== undefined && word !== ''), ...one.details.map(detail => detail.text)]
  return FRAME + words.reduce((sum, word) => sum + textWidth(word ?? ''), 0) + (one.bar ? GAP + barWidth / COLUMN_PX : 0)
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
  if (typeof beside === 'number') other = 2 + beside + 0.5
  else if (beside) other = 2 + FRAME + textWidth(beside.label) + (beside.hasDot ? GAP + 1.5 : 0)

  const content = segments.reduce((sum, one) => sum + largeWidth(one), segments.length - 1)
  const left = Math.min(line * USAGE_SHARE, line - other) - content
  if (left < 0 || segments.length === 0) return { isLarge: false, barWidth: SMALL_BAR }
  // Only the bars take what is left: the padding is the same in every pill.
  const bars = segments.filter(one => one.bar).length
  const longer = bars === 0 ? 0 : Math.min(MAX_BAR - BAR.width, Math.floor((left / bars) * COLUMN_PX))
  return { isLarge: true, barWidth: BAR.width + longer }
}
