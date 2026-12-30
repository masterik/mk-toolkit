import type { Segment, Tone } from './usage'

// The desktop row's drawings. An Svg is drawn as an image, so of the theme only the text color reaches
// it, as `currentColor`. The others are fixed, picked to read on a light and a dark theme.

/** The app's button is 28 px tall, and a pill's border takes 1 px above and below. */
export const ICON = { width: 16, height: 26 }
/** A bar's size in a large pill with no width to spare. */
export const BAR = { width: 44, height: 9 }

const TONES: Record<Tone, string> = { success: '#3fa66b', warning: '#d9962b', error: '#d64545', inactive: '#8a8a8a' }

/** Each pill's own color, as RGB. */
const TINTS: Record<Segment['key'], string> = {
  context: '59,130,246',
  hours: '34,160,94',
  week: '139,92,246',
  cache: '6,150,180',
}
const ALERTS: Partial<Record<Tone, string>> = { warning: '217,150,30', error: '220,70,70', inactive: '127,127,127' }

/** A pill keeps its own color until its figure needs attention. */
const colorOf = ({ key, tone }: Segment) => ALERTS[tone] ?? TINTS[key]

export const pillStyle = (segment: Segment) => tinted(colorOf(segment))

/** The PR's pill: grey while it waits, as its icon then has the text's color. */
export const pullStyle = (tone: Tone) => tinted(tone === 'success' ? '63,166,107' : tone === 'error' ? '220,70,70' : '127,127,127')

/** Translucent, so a pill sits on any theme. */
function tinted(rgb: string) {
  return { borderStyle: 'round', borderColor: `rgba(${rgb},0.35)`, backgroundColor: `rgba(${rgb},0.12)` }
}

const ICONS: Record<Segment['key'], string> = {
  // Stacked sheets: what the conversation has piled up.
  context: '<path d="M12 3 21 8l-9 5-9-5z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  // A dial with its needle.
  hours: '<path d="M5.5 19a9 9 0 1 1 13 0"/><path d="m12 13 4-4.5"/>',
  // A calendar page.
  week: '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10.5h17M8 2.5V7M16 2.5V7"/>',
  // A bolt.
  cache: '<path d="M13.5 2.5 4.5 13.5H11l-1 8 9.5-11.5H13z"/>',
}

/** The icon, centered in a drawing as tall as the pill's inside: this is what sets the pill's height. */
export const iconSvg = (segment: Segment) => stroked(ICONS[segment.key], `rgb(${colorOf(segment)})`)

/** Holds a place in the line, and shows nothing. */
export const BLANK = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'

/** Two branches, one with an arrow back: a pull request. While it waits, it has the text's color. */
export const pullSvg = (tone: Tone) =>
  stroked(
    '<circle cx="6" cy="5.5" r="2.7"/><circle cx="6" cy="18.5" r="2.7"/><circle cx="18" cy="18.5" r="2.7"/>' +
      '<path d="M6 8.2v7.6M18 15.8V9a3.5 3.5 0 0 0-3.5-3.5h-2M15.3 2.7l-2.8 2.8 2.8 2.8"/>',
    tone === 'warning' ? 'currentColor' : TONES[tone],
  )

/** The button's menu part, as tall as a pill's inside. Grey: neither theme gives an Svg the button's text color. */
export const CHEVRON = { width: 12, height: ICON.height }
/** Points to where the button grows as the menu opens, and back when it is open. It turns while the menu moves. */
export function chevronSvg(isOpen: boolean, isTurning: boolean): string {
  const [from, to] = isOpen ? [0, 180] : [180, 0]
  const turn = `@media (prefers-reduced-motion: no-preference){g{animation:turn .18s ease-out}}@keyframes turn{from{transform:rotate(${from}deg)}}`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CHEVRON.width}" height="${CHEVRON.height}" viewBox="0 0 12 26">` +
    `<style>g{transform-origin:6px 13px;transform:rotate(${to}deg)}${isTurning ? turn : ''}</style>` +
    '<g><path d="M7.8 9.5 4.2 13l3.6 3.5" fill="none" stroke="#7f7f7f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>'
  )
}

function stroked(shape: string, color: string): string {
  const { width, height } = ICON
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<g transform="translate(0 ${(height - width) / 2}) scale(${width / 24})" fill="none" stroke="${color}" ` +
    `stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${shape}</g></svg>`
  )
}

/** A pulsing dot, for a state that ends by itself. It stands still for a person who asked for less motion. */
export const DOT = { width: 10, height: 10 }
export const DOT_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${DOT.width}" height="${DOT.height}" viewBox="0 0 10 10">` +
  '<style>@media (prefers-reduced-motion: no-preference){' +
  '.dot{animation:dot 1.6s ease-in-out infinite}.ring{transform-origin:5px 5px;animation:ring 1.6s ease-out infinite}}' +
  '@keyframes dot{50%{opacity:.45}}@keyframes ring{from{transform:scale(.5);opacity:.6}to{transform:scale(1);opacity:0}}</style>' +
  `<circle class="ring" cx="5" cy="5" r="5" fill="currentColor" opacity="0"/>` +
  `<circle class="dot" cx="5" cy="5" r="2.75" fill="currentColor"/></svg>`

/**
 * A rounded bar. With an `elapsed` time, the gap between the use and the time is hatched: grey
 * while there is margin, in the bar's color where the use is ahead. `from` another width, it moves to its own
 * one, drawn as wide as the wider of the two.
 */
export function barSvg({ fill, elapsed }: NonNullable<Segment['bar']>, tone: Tone, goal = BAR.width, from = goal): string {
  const width = Math.max(goal, from)
  const { height } = BAR
  const color = TONES[tone]
  const x = (percent: number) => Math.round((percent / 100) * width * 10) / 10
  const [used, time] = [x(fill), x(elapsed ?? fill)]
  const solid = Math.min(used, time)
  const gap = Math.abs(used - time)
  const hatch = used > time ? color : '#8a8a8a'
  const scale = (to: number) => `transform:scaleX(${to / width})`
  // The curve and the time of `slide.tsx`, which moves what comes after the bar.
  const move =
    `<style>.move{${scale(goal)}}@media (prefers-reduced-motion: no-preference){.move{animation:move .18s cubic-bezier(.215,.61,.355,1)}}` +
    `@keyframes move{from{${scale(from)}}}</style>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs><clipPath id="c"><rect width="${width}" height="${height}" rx="${height / 2}"/></clipPath>` +
    `<pattern id="h" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
    `<rect width="4" height="4" fill="${hatch}" fill-opacity="0.3"/><rect width="1.7" height="4" fill="${hatch}"/></pattern></defs>` +
    (from === goal ? '' : `${move}<g class="move">`) +
    `<g clip-path="url(#c)"><rect width="${width}" height="${height}" fill="#7f7f7f" fill-opacity="0.25"/>` +
    `<rect width="${solid}" height="${height}" fill="${color}"/>` +
    (gap > 0 ? `<rect x="${solid}" width="${gap}" height="${height}" fill="url(#h)"/>` : '') +
    `</g>${from === goal ? '' : '</g>'}</svg>`
  )
}
