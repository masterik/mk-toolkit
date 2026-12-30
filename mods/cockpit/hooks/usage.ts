import type { SessionPromptCache, SessionRateLimit, SessionUsage } from 'claude-code'

// What the pill shows, worked out from `$.session.usage()` alone: no `$` here.

export type Tone = 'success' | 'warning' | 'error' | 'inactive'

export type Segment = {
  key: 'context' | 'cache' | 'hours' | 'week'
  label: string
  value: string
  /** A limit's bar: its use, and how much of its window has gone, 0 to 100 each. It stands for `value`. */
  bar?: { fill: number; elapsed?: number }
  /** What a limit's bar can't say. */
  note?: string
  tone: Tone
  /** What the desktop pill adds when there is room: the lowest level comes first and leaves last. */
  details: { level: number; text: string; isMain?: boolean }[]
  /** The hover card, one entry a line. */
  card: string[]
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const clamp = (n: number) => Math.min(100, Math.max(0, n))

export function duration(ms: number): string {
  const minutes = Math.floor(Math.max(0, ms) / MINUTE)
  if (minutes < 1) return '<1m'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return minutes % 60 ? `${hours}h${String(minutes % 60).padStart(2, '0')}` : `${hours}h`
  return hours % 24 ? `${Math.floor(hours / 24)}d${hours % 24}h` : `${Math.floor(hours / 24)}d`
}

function time(ms: number): string {
  const at = new Date(ms)
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}

/** The limits another session or an earlier run last read, and when. */
export type Saved = { at: number; rateLimits: SessionRateLimit[] }

/** The stored value, or null for anything another version could have left there. */
export function parseSaved(value: unknown): Saved | null {
  const { at, rateLimits } = (value ?? {}) as Partial<Saved>
  if (typeof at !== 'number' || !Array.isArray(rateLimits)) return null
  // Without a reset time, nothing says when the reading stops being true.
  const isUsable = (one: SessionRateLimit) => typeof one?.percentUsed === 'number' && Number.isFinite(Date.parse(one.resetsAt ?? ''))
  return { at, rateLimits: rateLimits.filter(isUsable) }
}

const clock = (ms: number) => `${DAYS[new Date(ms).getDay()]} ${time(ms)}`

function count(n: number): string {
  if (n < 1000) return String(n)
  const thousands = Math.round(n / 1000)
  return thousands < 1000 ? `${thousands}k` : `${Math.round(n / 100_000) / 10}M`
}

function contextSegment({ context }: SessionUsage): Segment | null {
  if (context.percent === undefined || context.tokens === undefined) return null
  const used = clamp(context.percent)
  return {
    key: 'context',
    label: 'ctx',
    value: count(context.tokens),
    tone: used >= 80 ? 'error' : used >= 60 ? 'warning' : 'success',
    details: [{ level: 2, text: `of ${count(context.window)}` }],
    card: ['Context window', `${count(context.tokens)} of ${count(context.window)} tokens`, `${Math.round(used)}% used`],
  }
}

/** When the 7-day limit runs out at the window's average pace, if that is before the reset. */
export function runsOutAt(used: number, resetAt: number, now: number): number | null {
  const elapsed = now - (resetAt - 7 * DAY)
  // A few hours or a few percent say too little about a week.
  if (elapsed < DAY || used < 15 || used >= 100) return null
  const at = now + ((100 - used) * elapsed) / used
  return at < resetAt ? at : null
}

function limitSegment(limit: SessionRateLimit, now: number): Segment | null {
  const isWeek = limit.kind === 'seven_day'
  if (!isWeek && limit.kind !== 'five_hour') return null
  const key = isWeek ? 'week' : 'hours'
  const label = isWeek ? '7d' : '5h'
  const title = isWeek ? '7-day limit' : '5-hour limit'
  const resetAt = limit.resetsAt ? Date.parse(limit.resetsAt) : NaN
  // The reading is of a window that has ended; the next response brings the new one.
  if (resetAt <= now) {
    return { key, label, value: '', bar: { fill: 0 }, note: '–', tone: 'inactive', details: [], card: [title, 'Reset; no new reading yet'] }
  }

  const used = Math.max(0, limit.percentUsed)
  const card = [title, `${used}% used`]
  let elapsed: number | undefined
  let ahead = 0
  let out: number | null = null
  if (Number.isFinite(resetAt)) {
    const span = isWeek ? 7 * DAY : 5 * HOUR
    elapsed = clamp(((span - (resetAt - now)) / span) * 100)
    ahead = used - elapsed
    out = isWeek ? runsOutAt(used, resetAt, now) : null
    card.push(`${Math.round(elapsed)}% of the time elapsed`, `Resets in ${duration(resetAt - now)}, ${clock(resetAt)}`)
    if (out !== null) card.push(`At this pace, runs out ${clock(out)}`)
  }

  const details: Segment['details'] = [{ level: 1, text: `${Math.round(used)}%`, isMain: true }]
  if (Number.isFinite(resetAt)) details.push({ level: 3, text: `${duration(resetAt - now)} left` })

  return {
    key,
    label,
    value: `${Math.round(used)}%`,
    bar: { fill: clamp(used), ...(elapsed === undefined ? {} : { elapsed }) },
    ...(out === null ? {} : { note: `⚠ ${DAYS[new Date(out).getDay()]}` }),
    tone: used >= 90 || ahead >= 15 ? 'error' : ahead > 0 ? 'warning' : 'success',
    details,
    card,
  }
}

function cacheSegment(cache: SessionPromptCache | undefined, now: number): Segment {
  if (!cache) {
    const card = ['Prompt cache', 'No reading before the first answer']
    return { key: 'cache', label: 'cache', value: '–', tone: 'inactive', details: [], card }
  }
  const left = cache.isWarm ? (cache.expiresAt ?? 0) - now : 0
  if (left <= 0) {
    const card = ['Prompt cache', 'Nothing cached']
    if (cache.recacheTokens) card.push(`The next message writes ${count(cache.recacheTokens)} tokens again`)
    return { key: 'cache', label: 'cache', value: 'cold', tone: 'error', details: [], card }
  }
  const soon = cache.ttl === '1h' ? 10 * MINUTE : MINUTE
  return {
    key: 'cache',
    label: 'cache',
    value: duration(left),
    tone: left < soon ? 'warning' : 'success',
    details: [{ level: 4, text: `until ${time(cache.expiresAt ?? 0)}` }],
    card: ['Prompt cache', `Expires at ${clock(cache.expiresAt ?? 0)}`],
  }
}

/** A saved limit in grey: it can be too low by now, so it raises no alarm. */
function muted(one: Segment, at: number): Segment {
  const { note, ...rest } = one
  // A window that has ended has its own note and card.
  if (one.tone === 'inactive') return one
  return { ...rest, tone: 'inactive', card: [...one.card.filter(line => !line.startsWith('At this pace')), `Last known, from ${clock(at)}`] }
}

/**
 * The pill's segments, in order. A figure the engine does not have is left out, except the cache, which is
 * always there. Before the first answer the limits are the saved ones. After it, no limits means there are none: not a subscription.
 */
export function segmentsOf(usage: SessionUsage, now: number, saved: Saved | null = null): Segment[] {
  const old = usage.rateLimits.length === 0 && !usage.promptCache ? saved : null
  const limit = (kind: string) => {
    const found = (old ?? usage).rateLimits.find(one => one.kind === kind)
    const segment = found ? limitSegment(found, now) : null
    return segment && old ? muted(segment, old.at) : segment
  }
  return [contextSegment(usage), cacheSegment(usage.promptCache, now), limit('five_hour'), limit('seven_day')].filter(
    one => one !== null,
  )
}
