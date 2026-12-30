import { BAR } from './art'
import type { Segment } from './usage'

// How much a desktop pill can say in the width of the panel. Lengths are in columns, the width of a
// "0": letters are narrower on average, so a line that fits by this count fits on the screen.

const LEVELS = 4
/** A pill's padding and border, and its icon. */
const FRAME = 2.5 + 2.25
export const GAP = 0.75
/** Fewer pixels than a column has: a bar must never push the last pill to a second line. */
const COLUMN_PX = 7
/** A longer bar says no more, in pixels. */
const MAX_BAR = 100
/** The free width a pill takes beside its content, at most: a wider pill looks empty. */
const MAX_SPARE = 3

const textWidth = (text: string) => GAP + text.length

/** The words of a pill at a level: what is always there, and the details up to that level. */
export const detailsOf = (one: Segment, level: number) => one.details.filter(detail => detail.level <= level)

function widthOf(one: Segment, level: number): number {
  const always = one.bar ? [one.label, one.note] : [one.value]
  const words = [...always.filter(word => word !== undefined && word !== ''), ...detailsOf(one, level).map(detail => detail.text)]
  return FRAME + words.reduce((sum, word) => sum + textWidth(word ?? ''), 0) + (one.bar ? GAP + BAR.width / COLUMN_PX : 0)
}

/** What stands beside the usage pills: the PR's text with its dot, or a button's width. */
export type Beside = { label: string; hasDot: boolean } | number | null

export type Fit = {
  /** The highest level of details that fits on one line, the same for every pill. */
  level: number
  /** In pixels, the same for every bar: they take what is left first. */
  barWidth: number
  /** Each pill's width in columns, where they do not fill the line; null where they share all of it. */
  widths: number[] | null
}

export function fit(segments: Segment[], columns: number, beside: Beside): Fit {
  let room = columns - 2 - (segments.length - 1)
  if (typeof beside === 'number') room -= 1 + beside + 0.5
  else if (beside) room -= 1 + FRAME + textWidth(beside.label) + (beside.hasDot ? GAP + 1.5 : 0)

  const leftAt = (level: number) => room - segments.reduce((sum, one) => sum + widthOf(one, level), 0)
  let level = LEVELS
  while (level > 0 && leftAt(level) < 0) level -= 1
  const left = Math.max(0, leftAt(level))
  const bars = segments.filter(one => one.bar).length
  const longer = bars === 0 ? 0 : Math.min(MAX_BAR - BAR.width, Math.floor((left / bars) * COLUMN_PX))
  const spare = left - (bars * longer) / COLUMN_PX
  const isFull = segments.length > 0 && spare <= MAX_SPARE * segments.length
  const widths = segments.map(one => widthOf(one, level) + (one.bar ? longer / COLUMN_PX : 0) + MAX_SPARE)
  return { level, barWidth: BAR.width + longer, widths: isFull ? null : widths }
}
