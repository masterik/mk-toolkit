import { describe, expect, test } from 'claude-code/testing'

import { barSvg } from '../hooks/art'
import { fit, largeWidth } from '../hooks/fit'
import { blockerOf, extrasOf, isAsking, parsePulls, parseStatus, stepsOf } from '../hooks/repo'
import type { Local, Pull, Remote } from '../hooks/repo'
import { duration, parseSaved, runsOutAt, segmentsOf } from '../hooks/usage'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const NOW = Date.UTC(2026, 11, 28, 12)
const at = (ms: number) => new Date(NOW + ms).toISOString()

const local: Local = { branch: 'feat/x', head: 'a1', isDirty: false }
const pull: Pull = {
  number: 98, url: 'https://github.com/o/r/pull/98', isDraft: false, isCrossRepository: false, mergeable: 'MERGEABLE',
  mergeState: 'CLEAN', review: null, head: 'a1', ci: 'passed', openThreads: 0, hasMoreThreads: false,
}
const synced = { ahead: 0, behind: 0 }
const remote: Remote = { branch: 'feat/x', head: 'a1', defaultBranch: 'main', pull, sync: synced, isMerged: false, ahead: null }
const without: Remote = { ...remote, pull: null, sync: null, ahead: 2 }

const nextStep = (...args: Parameters<typeof stepsOf>) => stepsOf(...args)[0] ?? null

describe('next step', () => {
  test('the other possible steps follow it', () => {
    const dirty = { ...local, isDirty: true }
    const all = { ...pull, ci: 'failed', openThreads: 2 } as Pull
    expect(stepsOf(dirty, { ...remote, pull: all, sync: { ahead: 1, behind: 0 } })).toEqual(['commit', 'push', 'fix-ci', 'comments'])
    // Create PR commits first, so it needs no commit yet.
    expect(stepsOf(dirty, { ...without, ahead: 0 })).toEqual(['commit', 'create-pr'])
    // Not offered: Finish over uncommitted changes, and anything on a checkout that is behind.
    expect(stepsOf(dirty, remote)).toEqual(['commit'])
    expect(stepsOf(dirty, { ...remote, pull: all, sync: { ahead: 1, behind: 1 } })).toEqual(['commit'])
    expect(stepsOf(dirty, { ...without, ahead: null })).toEqual(['commit'])
  })

  test('the menu adds what fits the next step', () => {
    expect(extrasOf('create-pr')).toEqual(['draft-pr', 'review', 'merge'])
    expect(extrasOf('commit')).toEqual(['review'])
    // The work is on GitHub: a local review or merge is no longer the way.
    for (const step of ['fix-ci', 'comments', 'finish', undefined] as const) expect(extrasOf(step)).toEqual([])
  })

  test('the first match wins', () => {
    const all = { ...pull, ci: 'failed', openThreads: 2 } as Pull
    const ahead = { ahead: 1, behind: 0 }
    expect(nextStep({ ...local, isDirty: true }, { ...remote, pull: all, sync: ahead })).toBe('commit')
    expect(nextStep(local, { ...remote, pull: all, sync: ahead })).toBe('push')
    expect(nextStep(local, { ...remote, pull: all })).toBe('fix-ci')
    expect(nextStep(local, { ...remote, pull: { ...all, ci: 'passed' } })).toBe('comments')
    expect(nextStep(local, remote)).toBe('finish')
    expect(nextStep(local, without)).toBe('create-pr')
  })

  test('nothing unknown is taken for a yes', () => {
    expect(nextStep(null, remote)).toBe(null)
    expect(nextStep(local, null)).toBe(null)
    expect(nextStep(local, { ...remote, sync: null })).toBe(null)
    expect(nextStep(local, { ...without, ahead: null })).toBe(null)
    // GitHub's answer is about another commit or branch than the one checked out.
    expect(nextStep({ ...local, head: 'b2' }, remote)).toBe(null)
    expect(nextStep({ ...local, branch: 'other' }, remote)).toBe(null)
  })

  test('no PR is offered on the default branch, with nothing to merge, or after the merge', () => {
    expect(nextStep(local, { ...without, defaultBranch: 'feat/x' })).toBe(null)
    expect(nextStep(local, { ...without, ahead: 0 })).toBe(null)
    // A squash merge leaves the branch's commits off the default branch.
    expect(nextStep(local, { ...without, isMerged: true })).toBe(null)
  })

  test('anything that blocks the PR hides Finish and is named', () => {
    const blocked: [Partial<Pull>, string][] = [
      [{ isDraft: true }, 'draft'],
      [{ mergeable: 'CONFLICTING' }, 'conflict'],
      [{ ci: 'failed' }, 'CI failed'],
      [{ openThreads: 1 }, '1 open thread'],
      [{ openThreads: 2 }, '2 open threads'],
      [{ hasMoreThreads: true }, 'over 100 threads'],
      [{ review: 'CHANGES_REQUESTED' }, 'changes requested'],
      [{ ci: 'running' }, 'CI running'],
      [{ review: 'REVIEW_REQUIRED' }, 'needs review'],
      [{ mergeState: 'BEHIND' }, 'behind base'],
      [{ mergeState: 'BLOCKED' }, 'blocked'],
      [{ mergeable: 'UNKNOWN' }, 'checking'],
    ]
    for (const [change, reason] of blocked) {
      const one = { ...pull, ...change }
      expect(blockerOf(one, synced)).toBe(reason)
      expect(nextStep(local, { ...remote, pull: one }) === 'finish').toBe(false)
    }
    expect(blockerOf(pull, { ahead: 1, behind: 1 })).toBe('out of sync')
    expect(blockerOf(pull, null)).toBe('out of sync')
    expect(blockerOf(pull, synced)).toBe(null)
    expect(blockerOf({ ...pull, ci: 'none', review: 'APPROVED' }, synced)).toBe(null)
  })
})

describe('reading', () => {
  test('git status: branch, commit, untracked files, detached and unborn heads', () => {
    expect(parseStatus('# branch.oid a1\n# branch.head feat/x\n# branch.ab +0 -0\n')).toEqual(local)
    expect(parseStatus('# branch.oid a1\n# branch.head feat/x\n? new.txt\n').isDirty).toBe(true)
    expect(parseStatus('# branch.oid (initial)\n# branch.head (detached)\n')).toEqual({ isDirty: false })
  })

  test('git status: another checkout inside this one is nothing to commit', () => {
    const head = '# branch.oid a1\n# branch.head feat/x\n'
    expect(parseStatus(`${head}? .claude/worktrees/w/\n`)).toEqual(local)
    expect(parseStatus(`${head}? "caf\\303\\251/"\n`)).toEqual(local)
    expect(parseStatus(`${head}? .claude/worktrees/w/\n? d/f\n`).isDirty).toBe(true)
  })

  test('an answer without the repository throws: it is not "no PR"', () => {
    expect(() => parsePulls('{"data":{"repository":null}}', 'x')).toThrow()
  })
})

describe('usage', () => {
  const usage = (extra: object) => ({ startedAt: 0, context: { window: 200_000 }, rateLimits: [], ...extra }) as any
  /** The figure the case is about: without a cache reading, the cache pill is only a placeholder. */
  const one = (extra: object) => segmentsOf(usage(extra), NOW).find(({ key }) => key !== 'cache' || 'promptCache' in extra)
  const week = (percentUsed: number, resetIn: number) =>
    one({ rateLimits: [{ kind: 'seven_day', percentUsed, resetsAt: at(resetIn) }] })

  test('a figure that is not reported is left out, but the cache stays, in grey', () => {
    expect(segmentsOf(usage({}), NOW).map(({ key, value, tone }) => [key, value, tone])).toEqual([['cache', '–', 'inactive']])
  })

  test('before the first answer the limits are the last known ones, in grey', () => {
    // 95% used and ahead of the time: a fresh reading is red and has a warning.
    const saved = {
      at: NOW - HOUR,
      rateLimits: [
        { kind: 'five_hour', percentUsed: 40, resetsAt: at(-1) },
        { kind: 'seven_day', percentUsed: 95, resetsAt: at(3 * DAY) },
      ],
    }
    const [, hours, week] = segmentsOf(usage({}), NOW, saved)
    expect([week?.tone, week?.note, week?.value]).toEqual(['inactive', undefined, '95%'])
    expect(week?.card.at(-1)).toMatch(/^Last known, from /)
    expect(week?.card.some(line => line.startsWith('At this pace'))).toBe(false)
    // Its window has ended since: the old use says nothing.
    expect([hours?.tone, hours?.note, hours?.value]).toEqual(['inactive', '–', ''])

    const fresh = segmentsOf(usage({ rateLimits: [{ kind: 'seven_day', percentUsed: 96, resetsAt: at(3 * DAY) }] }), NOW, saved)
    expect(fresh.map(({ value, tone }) => [value, tone])).toEqual([['–', 'inactive'], ['96%', 'error']])
    // An answer without limits: this account has none.
    const answered = segmentsOf(usage({ promptCache: { isWarm: false } }), NOW, saved)
    expect(answered.map(({ key }) => key)).toEqual(['cache'])
  })

  test('a stored value of another shape is dropped', () => {
    for (const value of [undefined, null, 3, {}, { at: 'x', rateLimits: [] }, { at: 1, rateLimits: {} }]) expect(parseSaved(value)).toBe(null)
    expect(parseSaved({ at: 1, rateLimits: [null, { kind: 'five_hour', percentUsed: 3 }] })).toEqual({ at: 1, rateLimits: [] })
  })

  test('context turns yellow at 60 and red at 80', () => {
    const tone = (percent: number) => one({ context: { window: 200_000, tokens: 1, percent } })?.tone
    expect([59, 60, 79, 80].map(tone)).toEqual(['success', 'warning', 'warning', 'error'])
  })

  test('context shows its tokens, and the share in the card', () => {
    const context = (tokens: number) => one({ context: { window: 1_000_000, tokens, percent: 42 } })
    expect([900, 84_400, 999_700, 1_250_000].map(n => context(n)?.value)).toEqual(['900', '84k', '1M', '1.3M'])
    expect(context(420_000)?.card).toEqual(['Context window', '420k of 1M tokens', '42% used'])
  })

  test('a limit is colored by its pace, and red from 90% whatever the pace', () => {
    // Half of the week has gone.
    const tone = (percent: number) => week(percent, 3.5 * DAY)?.tone
    expect([50, 51, 64, 65].map(tone)).toEqual(['success', 'warning', 'warning', 'error'])
    expect(week(90, HOUR)?.tone).toBe('error')
  })

  test('a window that has reset shows no stale figure', () => {
    expect(week(95, -HOUR)).toMatchObject({ value: '', note: '–', tone: 'inactive', bar: { fill: 0 } })
  })

  test('the run-out warning needs a day, 15%, and a pace past the reset', () => {
    // 60% in 3 days: the other 40% lasts 2 days, and the reset is 4 away.
    expect(runsOutAt(60, NOW + 4 * DAY, NOW)).toBe(NOW + 2 * DAY)
    expect(runsOutAt(40, NOW + 4 * DAY, NOW)).toBe(null)
    expect(runsOutAt(14, NOW + 6 * DAY, NOW)).toBe(null)
    expect(runsOutAt(60, NOW + 6.5 * DAY, NOW)).toBe(null)
    expect(week(60, 4 * DAY)).toMatchObject({ value: '60%', card: expect.arrayContaining(['60% used']) })
    expect(week(60, 4 * DAY)?.note).toMatch(/^⚠ (Tue|Wed|Thu)$/)
  })

  test('the cache counts down, warns by its lifetime, and goes cold', () => {
    const cache = (ttl: string, left: number) =>
      one({ promptCache: { isWarm: left > 0, ttl, expiresAt: NOW + left, recacheTokens: 90_000 } })
    expect(cache('1h', HOUR / 2)).toMatchObject({ value: '30m', tone: 'success' })
    expect(cache('1h', HOUR / 10)?.tone).toBe('warning')
    expect(cache('5m', HOUR / 30)?.tone).toBe('success')
    expect(cache('5m', 30_000)).toMatchObject({ value: '<1m', tone: 'warning' })
    expect(cache('1h', 0)).toMatchObject({ value: 'cold', tone: 'error' })
    // The last request cached nothing, whatever the time says.
    expect(one({ promptCache: { isWarm: false, ttl: '1h', expiresAt: NOW + HOUR } })?.value).toBe('cold')
  })

  test('durations stay short', () => {
    expect([59_000, 52 * 60_000, 2 * HOUR, 2.5 * HOUR, 3 * DAY, 3.5 * DAY].map(duration)).toEqual([
      '<1m', '52m', '2h', '2h30', '3d', '3d12h',
    ])
  })
})

test('only a question that ends the answer is open', () => {
  for (const text of ['Create it?', '**Create it?**\n\n- yes', 'Ça va ?', '作成しますか？', 'Go ("now?")', 'Which one?\n1. A\n2. B', '- Create it?']) expect(isAsking(text)).toBe(true)
  for (const text of ['Done.', 'See https://a.b/c?d=1 now', '', 'What changed?\nDone.', 'What changed? Two files.', 'Why?\n\n- a\n\nDone.']) expect(isAsking(text)).toBe(false)
})

test('the bar hatches the gap between the use and the time elapsed', () => {
  const bar = (fill: number, elapsed?: number) =>
    barSvg({ fill, ...(elapsed === undefined ? {} : { elapsed }) }, 'success')
  // 44 px wide: solid to the smaller of the two, hatched to the larger.
  expect(bar(25, 75)).toContain('<rect x="11" width="22"')
  expect(bar(75, 25)).toContain('<rect x="11" width="22"')
  expect(bar(50)).not.toContain('url(#h)')
  // On its way from another width, it is drawn as wide as the wider one, and scaled.
  const moving = barSvg({ fill: 50 }, 'success', 50, 100)
  expect(moving).toContain('width="100"')
  expect(moving).toContain('.move{transform:scaleX(0.5)}')
  expect(moving).toContain('from{transform:scaleX(1)}')
})

test('large pills take 80% of the line at most, and leave the button its room, however wide its menu is', () => {
  const rateLimits = ['five_hour', 'seven_day'].map(kind => ({ kind, percentUsed: 37, resetsAt: at(2 * HOUR) }))
  const pills = segmentsOf({ startedAt: 0, context: { window: 200_000, tokens: 84_000, percent: 42 }, rateLimits } as any, NOW)
  let seen = 0
  for (let button = 12; button <= 70; button += 1) {
    for (let columns = 60; columns <= 200; columns += 1) {
      const { isLarge, barWidth } = fit(pills, columns, button)
      if (!isLarge) continue
      seen += 1
      const usage = pills.reduce((sum, one) => sum + largeWidth(one, barWidth), pills.length - 1)
      if (usage > (columns - 2) * 0.8 + 0.001) throw new Error(`usage takes ${usage} of ${columns - 2} columns`)
      // A gap on each side of the free space; the button's border is outside its width.
      const used = usage + 2 + button + 0.25
      if (used > columns - 2) throw new Error(`${used} of ${columns - 2} columns, with a button of ${button}`)
    }
  }
  expect(seen > 0).toBe(true)
})
