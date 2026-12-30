import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import { BAR, BLANK, CHEVRON, DOT, DOT_SVG, ICON, barSvg, chevronSvg, iconSvg, pillStyle, pullStyle, pullSvg } from './art'
import { GAP, columnsOf, detailsWidth, fit } from './fit'
import { PASSING, PULLS_QUERY, blockerOf, commentsPrompt, extrasOf, fixCiPrompt, hasUntrackedFolder, isAsking, isCurrent, isReached, parsePulls, parseStatus, pushPrompt, stepsOf, toneOf } from './repo'
import type { Extra, Github, Local, Pull, Remote, Step, Sync } from './repo'
import { parseSaved, segmentsOf } from './usage'
import type { Saved, Segment } from './usage'

// The engine reads `$.noun.method(...)` from the source, so each call stays spelled out.

const LOCAL_MS = 5_000
const GITHUB_MS = 60_000
/** While CI runs, or GitHub works out whether the PR can merge, the answer changes soon. */
const PASSING_MS = 10_000

/** What the button itself can say. */
const MAIN_LABELS: Record<Exclude<Step, Extra>, string> = {
  commit: 'Commit',
  push: 'Push',
  'create-pr': 'Create PR',
  'fix-ci': 'Fix CI',
  comments: 'Fix comments',
  finish: 'Finish',
}
const LABELS: Record<Step, string> = { ...MAIN_LABELS, 'draft-pr': 'Draft PR', review: 'Review', merge: 'Merge locally' }
/** The steps that are an mkit skill, by command. For a command two steps share, the first one is its step. */
const SKILLS: Partial<Record<Step, string>> = {
  commit: 'mkit:commit',
  'create-pr': 'mkit:create-pr',
  finish: 'mkit:finish',
  'draft-pr': 'mkit:create-pr',
  review: 'mkit:review',
  // Without an open PR, the skill merges locally.
  merge: 'mkit:finish',
}
const ARGS: Partial<Record<Step, string>> = { 'draft-pr': 'as a draft' }

/** The desktop app sizes its own button to the label, so each is drawn as wide as the longest one, in columns. */
const BUTTON_WIDTH = Math.max(...Object.values(MAIN_LABELS).map(one => one.length)) + 1
/** The part of the button that opens its menu, and the line before each part but the first. */
const MORE_WIDTH = 3
const SPLIT = 0.125
/** How long a pressed button shows the press: the step itself can take a moment to start. */
const PRESSED_MS = 700

/** A pill in the desktop app: as wide as its content, with the same padding at both sizes. */
const PILL = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  columnGap: GAP,
  flexShrink: 0,
  paddingX: 1,
  paddingY: 0,
} as const

/** The 26 px inside a button's border, in lines of the app's 20 px. */
const INSIDE_HEIGHT = 1.3
/** When a slide of the menu is over for certain; `slide.tsx` takes less. */
const SLID_MS = 300

/** Translucent, so it reads on any theme. */
const FACE_HOVER = 'rgba(127,127,127,0.18)'
const DIVIDER = 'rgba(127,127,127,0.45)'

const pullText = ({ number }: Pull) => `Open PR #${number} ↗`
/** A menu item is as wide as its text, with a column on each side. */
const itemWidth = (text: string) => text.length + 2

const stepOf = (command: string) => (Object.keys(SKILLS) as Step[]).find(one => SKILLS[one] === command)

let hasGithub = true
let local: Local | null = null
let remote: Remote | null = null
let remoteAt = 0
/** The desktop app's Auto-fix is on for the PR, read only while its CI has failed. */
let isAutoFixed = false
/** The branch and commit GitHub was last asked about, answered or not. */
let askedFor = ''
let commands: ReadonlySet<string> = new Set()
/** Nothing is polled until a surface has drawn the row, so `claude -p` runs nothing. */
let isDrawn = false
let isWorking = false
let isPushing = false
/** The step whose button was just pressed. */
let pressed: Step | null = null
/** The step whose button has its menu open: another step's button starts closed. */
let menuOf: Step | null = null
/** The menu is on its way open or closed; its items stay drawn until it is closed. */
let isSliding = false
let sliding: { cancel: () => void } | undefined
/** The last button had a menu, so its pressed look keeps that width. */
let hadMenu = false
/** A permission prompt or a question is open. */
let isWaiting = false
/** The step Claude is on, until a turn ends without a question. */
let flow: Step | null = null
/** The desktop app's next-step box asks its question outside the answer's text. */
let hasAsked = false
let isRefreshing = false
/** A forced refresh was asked for while another one ran. */
let isForcedNext = false
let drawing = ''
/** The last limits any session read: they stand in until this one has its own. */
let saved: Saved | null = null
let ticker: { cancel: () => void } | undefined

/** Output of a command that succeeded; null for any failure, which is never an empty answer. */
async function run($: EngineInterface, argv: string[]): Promise<string | null> {
  try {
    // No optional locks: a poll must not get in the way of the person's own git command.
    const { exitCode, stdout } = await $.process.run(argv, { env: { GIT_OPTIONAL_LOCKS: '0' } })
    return exitCode === 0 ? stdout : null
  } catch {
    return null
  }
}

async function readLocal($: EngineInterface): Promise<Local | null> {
  const argv = ['git', 'status', '--porcelain=v2', '--branch']
  let status = await run($, argv)
  // Only when the folder decides: listing every file can be slow, and the flag would override a
  // `status.showUntrackedFiles=no` in the person's git config.
  if (status !== null && hasUntrackedFolder(status) && !parseStatus(status).isDirty) status = await run($, [...argv, '--untracked-files=all'])
  return status === null ? null : parseStatus(status)
}

async function readSync($: EngineInterface, head: string, pull: Pull): Promise<Sync> {
  if (pull.head === head) return { ahead: 0, behind: 0 }
  // Fails when the PR's head was never fetched: someone else pushed.
  const counts = await run($, ['git', 'rev-list', '--left-right', '--count', `${head}...${pull.head}`])
  const [ahead, behind] = (counts ?? '').trim().split(/\s+/).map(Number)
  return ahead === undefined || behind === undefined ? null : { ahead, behind }
}

/** Commits no remote's default branch has; null when no remote-tracking branch is there to count from. */
async function readAhead($: EngineInterface, head: string, defaultBranch: string): Promise<number | null> {
  const refs = await run($, ['git', 'for-each-ref', '--format=%(refname)', `refs/remotes/*/${defaultBranch}`])
  const bases = (refs ?? '').split('\n').filter(Boolean)
  if (bases.length === 0) return null
  const count = await run($, ['git', 'rev-list', '--count', head, '--not', ...bases])
  return count === null ? null : Number(count)
}

async function readRemote($: EngineInterface, branch: string, head: string): Promise<Remote | null> {
  const argv = ['gh', 'api', 'graphql', '-F', 'owner={owner}', '-F', 'name={repo}', '-f', `head=${branch}`]
  const answer = await run($, [...argv, '-f', `query=${PULLS_QUERY}`])
  if (answer === null) return null
  let github: Github
  try {
    github = parsePulls(answer, branch)
  } catch {
    return null
  }

  let pull: Pull | null = null
  let sync: Sync = null
  for (const one of github.open) {
    const its = await readSync($, head, one)
    // A fork's PR can share the branch's name: it is this branch's only if the checkout holds its head.
    if (one.isCrossRepository && its?.behind !== 0) continue
    pull = one
    sync = its
    break
  }
  // This branch's PR may be among those not read: unknown, not "no PR".
  if (!pull && github.hasMoreOpen) return null
  return {
    branch,
    head,
    defaultBranch: github.defaultBranch,
    pull,
    sync,
    isMerged: github.mergedHeads.includes(head),
    ahead: pull ? null : await readAhead($, head, github.defaultBranch),
  }
}

/** Asks the desktop app, which answers from its cache. False anywhere else, or when it can't tell. */
async function readAutoFix($: EngineInterface, { url }: Pull): Promise<boolean> {
  try {
    const { content, isError } = await $.mcp.call('ccd_pr', 'get_status', { url })
    const text = content.map(one => ('text' in one ? one.text : '')).join('')
    return !isError && JSON.parse(text).monitor?.auto_fix === true
  } catch {
    return false
  }
}

async function readCommands($: EngineInterface): Promise<ReadonlySet<string>> {
  try {
    return new Set((await $.command.list()).map(one => one.name))
  } catch {
    return new Set()
  }
}

async function refreshOnce($: EngineInterface, isForced: boolean): Promise<void> {
  local = await readLocal($)
  if (isForced || commands.size === 0) commands = await readCommands($)

  const { branch, head } = local ?? {}
  if (!hasGithub || !branch || !head) {
    remote = null
    isAutoFixed = false
    askedFor = ''
    return
  }
  const now = await $.clock.now()
  const subject = `${branch} ${head}`
  const pull = remote?.pull
  // CI can run behind a blocker that is named first.
  const isPassing = pull?.ci === 'running' || (pull && PASSING.has(blockerOf(pull, remote?.sync ?? null)))
  // No answer is asked for again too; an answer without a PR stands until the next turn or commit.
  const isOpen = remote === null || remote.pull !== null
  const isDue = isOpen && now - remoteAt >= (isPassing ? PASSING_MS : GITHUB_MS)
  if (isForced || subject !== askedFor || isDue) {
    askedFor = subject
    remoteAt = now
    remote = await readRemote($, branch, head)
  }
  isAutoFixed = remote?.pull?.ci === 'failed' && (await readAutoFix($, remote.pull))
}

/** Reads the checkout, and GitHub when that is due or `isForced`; one at a time. */
async function refresh($: EngineInterface, isForced: boolean): Promise<void> {
  if (isRefreshing) {
    // A tick is dropped, not queued: with a slow git the queue would never empty, and the row never redraw.
    if (isForced) isForcedNext = true
    return
  }
  isRefreshing = true
  try {
    await refreshOnce($, isForced)
    while (isForcedNext) {
      isForcedNext = false
      await refreshOnce($, true)
    }
  } finally {
    isRefreshing = false
  }
  if (flow && isReached(flow, local, remote)) flow = null
  await redraw($)
}

async function readSaved($: EngineInterface): Promise<Saved | null> {
  try {
    return parseSaved(await $.store.get('limits'))
  } catch {
    return null
  }
}

/** Keeps the limits for the next session, unless another session has read newer ones since `at`. */
async function saveLimits($: EngineInterface, next: Saved): Promise<void> {
  try {
    // A miss means that another session wrote in between: compare with what it wrote.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { value, version } = await $.store.get('limits', { isVersioned: true })
      if ((parseSaved(value)?.at ?? 0) > next.at) return
      if ((await $.store.set('limits', next, { ifVersion: version })).isSet) return
    }
  } catch {
    // The row still has this session's own reading.
  }
}

/** Redraws only when the row would differ: the figures also change with time alone. */
async function redraw($: EngineInterface): Promise<void> {
  const usage = await $.session.usage()
  // Another session can have read newer ones since.
  if (usage.rateLimits.length === 0) saved = await readSaved($)
  const segments = segmentsOf(usage, await $.clock.now(), saved)
  const shown = segments.map(({ bar, ...rest }) => [rest, Math.round(bar?.fill ?? 0), Math.round(bar?.elapsed ?? 0)])
  const now = JSON.stringify([shown, local, remote, isAutoFixed, isWaiting, flow, [...commands].filter(one => one.startsWith('mkit:'))])
  if (now === drawing) return
  drawing = now
  $.ui.invalidate('ui.render')
}

/** True when a pre-push hook is set, or when that can't be told. */
async function hasPrePushHook($: EngineInterface): Promise<boolean> {
  const paths = await run($, ['git', 'rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'])
  const [top, common] = (paths ?? '').split('\n')
  if (!top || !common) return true
  // Every scope, a worktree's own included; the last line wins. The `command` scope is left out: that
  // is how hooks are turned off for the git a mod runs, not what the person set.
  const set = await run($, ['git', 'config', '--show-scope', '--type=path', '--get-all', 'core.hooksPath'])
  const folders = (set ?? '').split('\n').filter(line => line !== '' && !line.startsWith('command\t'))
  const folder = folders.at(-1)?.replace(/^[^\t]*\t/, '') || `${common}/hooks`
  const isAbsolute = /^([/\\]|[A-Za-z]:)/.test(folder)
  try {
    return await $.fs.exists(`${isAbsolute ? folder : `${top}/${folder}`}/pre-push`)
  } catch {
    return true
  }
}

async function push($: EngineInterface, branch: string): Promise<void> {
  // A branch can track the default one: a plain push must land on the branch's own name.
  const format = '--format=%(push:remotename)%09%(push)'
  const [name, ref] = ((await run($, ['git', 'for-each-ref', format, `refs/heads/${branch}`])) ?? '').trim().split('\t')
  const target = ref?.replace('refs/remotes/', '')
  if (!name || target !== `${name}/${branch}`) {
    $.ui.toast(target ? `Not pushed: git would push to ${target}` : 'Not pushed: this branch has no push target')
    return
  }
  try {
    const { exitCode, stderr } = await $.process.run(['git', 'push'], {
      env: { GIT_TERMINAL_PROMPT: '0' },
      timeoutMs: 120_000,
    })
    const reason = stderr.split('\n').find(line => /rejected|error:|fatal:/.test(line)) ?? stderr
    $.ui.toast(exitCode === 0 ? `Pushed to ${target}` : `Push failed: ${reason.trim().slice(0, 200)}`)
  } catch (error) {
    $.ui.toast(`Push failed: ${String(error)}`)
  }
}

function showPress($: EngineInterface, step: Step): void {
  pressed = step
  $.ui.invalidate('ui.render')
  $.clock.after(PRESSED_MS, () => {
    pressed = null
    $.ui.invalidate('ui.render')
  })
}

function slideMenu($: EngineInterface): void {
  sliding?.cancel()
  isSliding = true
  sliding = $.clock.after(SLID_MS, () => {
    isSliding = false
    $.ui.invalidate('ui.render')
  })
  $.ui.invalidate('ui.render')
}

async function runSkill($: EngineInterface, command: string, args?: string): Promise<void> {
  try {
    await $.command.run({ command, ...(args === undefined ? {} : { args }) })
  } catch (error) {
    flow = null
    $.ui.invalidate('ui.render')
    $.ui.toast(`/${command} did not run: ${String(error)}`)
  }
}

export const register: Register = (on, options) => {
  const hasButtons = options?.buttons !== false
  hasGithub = options?.github !== false

  on('session.start', async ($, e, next) => {
    ticker?.cancel()
    flow = null
    pressed = null
    menuOf = null
    isSliding = false
    isWaiting = false
    hasAsked = false
    ticker = $.clock.every(LOCAL_MS, () => {
      if (isDrawn && !isWorking && !isPushing) void refresh($, false)
      else if (isDrawn) void redraw($)
    })
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    // The time of the reading, not of the write: what runs beneath can take a while.
    const at = await $.clock.now()
    const result = await next(e)
    if (e.changed.includes('rateLimits') && e.rateLimits.length > 0) await saveLimits($, { at, rateLimits: e.rateLimits })
    if (isDrawn) await redraw($)
    return result
  })

  on('session.state', async ($, e, next) => {
    isWaiting = e.status === 'waiting'
    if (isDrawn) await redraw($)
    return next(e)
  })

  // A skill starts from the person's command or from Claude's Skill tool.
  on('command.run', ($, e, next) => {
    flow = stepOf(e.command) ?? flow
    return next(e)
  })
  on('tool.call', { tool: 'Skill' }, ($, e, next) => {
    if (!e.agentId) flow = stepOf(e.skill) ?? flow
    return next(e)
  })
  on('tool.call', { tool: 'mcp__ccd_turn__wrap_up' }, ($, e, next) => {
    if (!e.agentId) hasAsked = Boolean(e.ask)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (!e.agentId) {
      if (e.reason !== 'answer' || !(hasAsked || isAsking(e.answer))) flow = null
      hasAsked = false
    }
    const result = await next(e)
    if (isDrawn && !e.agentId) void refresh($, true)
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'terminal') return next(e)
    isWorking = e.props.isWorking
    if (!isDrawn) {
      isDrawn = true
      saved = await readSaved($)
      void refresh($, true)
    }
    if (e.props.hasSurvey) return next(e)

    const segments = segmentsOf(await $.session.usage(), await $.clock.now(), saved)
    const pull = isCurrent(local, remote) ? remote.pull : null
    const blocker = pull && remote ? blockerOf(pull, remote.sync) : null
    // A step that waits for the person's answer is under way: its button would start it again.
    const isUnderWay = isWorking || isPushing || isWaiting || flow !== null
    const [wanted, ...rest] = hasButtons && !isUnderWay ? stepsOf(local, remote) : []
    const canRun = (one: Step) => {
      // Auto-fix wakes Claude on a failed check by itself.
      if (one === 'fix-ci' && isAutoFixed) return false
      const skill = SKILLS[one]
      return skill === undefined || commands.has(skill)
    }
    const offered = wanted && canRun(wanted) ? wanted : null
    const others = offered ? [...rest, ...extrasOf(offered)].filter(canRun) : []
    /** The step a press just started: its button shows that, and takes no press. */
    const busy = hasButtons ? (pressed ?? (isPushing ? 'push' : null)) : null
    const step = busy ?? offered
    if (!busy) hadMenu = others.length > 0 || (offered !== null && pull !== null)
    const hasMenu = hadMenu
    if (!step || busy) {
      menuOf = null
      isSliding = false
    }
    const isOpen = step !== null && menuOf === step
    const hasItems = isOpen || (isSliding && e.surface === 'desktop')
    if (segments.length === 0 && !pull && !step) return next(e)
    // The button says what the status would, so only one of the two shows.
    const shown = step ? null : pull
    const label = shown ? `#${shown.number} ${blocker ?? 'ready'}` : ''

    // Each prompt is submitted inside the press: only there does it count as the person's.
    const press = async (step: Step) => {
      if (pressed || isPushing) return
      menuOf = null
      const skill = SKILLS[step]
      if (step !== 'push') showPress($, step)
      if (skill !== undefined) {
        flow = step
        void runSkill($, skill, ARGS[step])
        return
      }
      if (!pull) return
      const branch = local?.branch
      if (step === 'fix-ci') {
        flow = step
        void $.prompt.submit({ text: fixCiPrompt(pull), asUser: true, consent: 'Pressed Fix CI' })
      } else if (step === 'comments') {
        flow = step
        void $.prompt.submit({ text: commentsPrompt(pull), asUser: true, consent: 'Pressed Fix comments' })
      } else if (step === 'push' && branch) {
        isPushing = true
        $.ui.invalidate('ui.render')
        try {
          if (await hasPrePushHook($)) {
            flow = step
            void $.prompt.submit({ text: pushPrompt(pull), asUser: true, consent: 'Pressed Push' })
          } else {
            await push($, branch)
          }
        } finally {
          isPushing = false
          $.ui.invalidate('ui.render')
          void refresh($, true)
        }
      }
    }

    const items = [...others.map(one => LABELS[one]), ...(pull ? [pullText(pull)] : [])]
    const menuWidth = items.reduce((sum, text) => sum + SPLIT + itemWidth(text), 0)
    const toggle = () => {
      menuOf = isOpen ? null : step
      slideMenu($)
    }

    const { Box, Button, Link, Text } = $.ui.resolve(e)
    const isDesktop = e.surface === 'desktop'
    const sizeWith = (menu: number) => {
      const buttons = BUTTON_WIDTH + (hasMenu ? SPLIT + MORE_WIDTH : 0) + menu
      return fit(segments, e.props.bodyColumns, step ? buttons : shown ? { label, hasDot: PASSING.has(blocker) } : null)
    }
    const size = sizeWith(isOpen ? menuWidth : 0)
    // The pills change size while the menu slides, so together they never need more than the line.
    const before = isSliding ? sizeWith(isOpen ? 0 : menuWidth) : size
    const figures = () => {
      if (e.surface !== 'desktop') {
        return segments.map(one => (
          <Box key={one.key} flexDirection="row" columnGap={1} flexShrink={0}>
            <Text dimColor>{one.label}</Text>
            <Text {...(one.tone === 'success' ? {} : { color: one.tone })}>{[one.value, one.note].filter(Boolean).join(' ')}</Text>
          </Box>
        ))
      }
      const { Client, Svg } = $.ui.resolve(e)
      const words = (one: Segment) => (one.bar ? one.note : one.value)
      const colorOf = (one: Segment) => (one.tone === 'success' ? {} : { color: one.tone })
      const bar = (one: Segment) => {
        if (!one.bar) return null
        const [from, to] = [before.barWidth, size.barWidth]
        const isMoving = from !== to
        const drawing = <Svg source={barSvg(one.bar, one.tone, to, from)} alt={one.value || 'no reading'} width={Math.max(from, to)} height={BAR.height} />
        return (
          <Box key={`bar-${one.key}`} flexDirection="row" alignItems="center" flexShrink={0} height={INSIDE_HEIGHT}>
            <Client key={`bar-slide-${one.key}`} module="./slide.tsx" props={{ width: columnsOf(to), less: columnsOf(Math.min(from, to)), isIdle: !isMoving }} />
            {isMoving && <Svg source={BLANK} alt="" width={Math.min(from, to)} height={BAR.height} />}
            {isMoving ? <Box position="absolute" top={0} bottom={0} left={0} flexDirection="row" alignItems="center">{drawing}</Box> : drawing}
          </Box>
        )
      }
      /** What only a large pill says, behind a window that slides open. At rest the text has its own width. */
      const more = (one: Segment) => {
        if (one.details.length === 0) return null
        const isMoving = before.isLarge !== size.isLarge
        const width = detailsWidth(one)
        // A little wider than the text, so no letter is cut before the window closes on it.
        const window = isMoving ? ({ position: 'absolute', top: 0, bottom: 0, left: 0, width: width + 3 } as const) : {}
        return (
          <Box key={`more-${one.key}`} flexDirection="row" alignItems="center" flexShrink={0} height={INSIDE_HEIGHT} overflow="hidden">
            <Client key={`slide-${one.key}`} module="./slide.tsx" props={{ width: size.isLarge ? width : 0, isIdle: !isMoving }} />
            {(size.isLarge || isMoving) && (
              <Box {...window} flexDirection="row" alignItems="center" columnGap={GAP} paddingLeft={GAP}>
                {one.details.map(({ text, isMain }) => (
                  <Text tabular wrap="truncate" {...(isMain ? { bold: true, ...colorOf(one) } : { dimColor: true })}>{text}</Text>
                ))}
              </Box>
            )}
          </Box>
        )
      }
      return segments.map(one => (
        <Box key={one.key} {...PILL} {...pillStyle(one)}>
          <Svg source={iconSvg(one)} alt={one.label} width={ICON.width} height={ICON.height} />
          {/* The icon says context and cache; the two limits differ by their span. */}
          {one.bar && <Text>{one.label}</Text>}
          {words(one) && bar(one)}
          {/* Without a gap between the two: a closed window must leave none. */}
          <Box flexDirection="row" alignItems="center" flexShrink={0}>
            {words(one) ? <Text bold tabular wrap="truncate" {...colorOf(one)}>{words(one)}</Text> : bar(one)}
            {more(one)}
          </Box>
          <Box
            position="absolute"
            bottom={1.5}
            left={0}
            display="none"
            hover={{ display: 'flex' }}
            flexDirection="column"
            paddingX={1}
            borderStyle="round"
            borderColor="subtle"
            backgroundColor="background"
          >
            {one.card.map((line, i) => (
              <Text size="footnote" dimColor={i > 0} wrap="truncate">{line}</Text>
            ))}
          </Box>
        </Box>
      ))
    }

    const pulse = () => {
      if (e.surface !== 'desktop') return null
      const { Svg } = $.ui.resolve(e)
      return <Svg source={DOT_SVG} alt="In progress" width={DOT.width} height={DOT.height} />
    }
    const pullIcon = () => {
      if (e.surface !== 'desktop') return null
      const { Svg } = $.ui.resolve(e)
      return <Svg source={pullSvg(toneOf(blocker))} alt={`Pull request: ${blocker ?? 'ready'}`} width={ICON.width} height={ICON.height} />
    }
    const FACE = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingX: 0, borderStyle: 'single' } as const
    // The padding and the border bring one line of text to the native button's 28 px.
    const LINE = 0.3
    /** A part of the button, on the button's own color. The hover is a tint: no theme color is only a little lighter or darker. */
    const face = (key: string, width: number, paddingY: number, content: RenderChildren) => (
      <Box key={key} width={width} flexShrink={0} flexDirection="row" alignItems="center" justifyContent="center" paddingY={paddingY} hover={{ backgroundColor: FACE_HOVER }}>
        {content}
      </Box>
    )
    const pullLink = () =>
      pull && (
        <Link href={pull.url} label={`Open PR #${pull.number}`}>
          <Text color={isDesktop ? 'inverseText' : 'text'}>{pullText(pull)}</Text>
        </Link>
      )
    const divider = () => <Box width={SPLIT} height={0.8} flexShrink={0} backgroundColor={DIVIDER} />
    /** What the menu holds. In the desktop app each item is one more part of the button. */
    const menuItems = () => {
      if (!isDesktop) return [...others.map(one => <Button key={one} label={LABELS[one]} onPress={() => press(one)} />), pullLink()]
      const label = (one: Step) => <Text color="inverseText" wrap="truncate">{LABELS[one]}</Text>
      return [
        ...others.flatMap(one => [
          divider(),
          <Button key={one} label={LABELS[one]} plain onPress={() => press(one)}>
            {face(`item-${one}`, itemWidth(LABELS[one]), LINE, label(one))}
          </Button>,
        ]),
        pull && divider(),
        pull && face('item-pull', itemWidth(pullText(pull)), LINE, pullLink()),
      ]
    }
    /**
     * The menu in the desktop app: a window on the items, which the Client in it opens and closes. The items are
     * out of the flow, so they never set its width. At rest an open one has its own width: without a
     * running Client it still opens, in one step.
     */
    const menu = () => {
      if (e.surface !== 'desktop') return null
      const { Client } = $.ui.resolve(e)
      return (
        <Box key="menu" flexDirection="row" flexShrink={0} height={INSIDE_HEIGHT} overflow="hidden" {...(isOpen && !isSliding ? { width: menuWidth } : {})}>
          <Client key="slide" module="./slide.tsx" props={{ width: isOpen ? menuWidth : 0 }} />
          {hasItems && (
            <Box position="absolute" top={0} bottom={0} left={0} width={menuWidth} flexDirection="row" alignItems="center">
              {menuItems()}
            </Box>
          )}
        </Box>
      )
    }
    const chevron = () => {
      if (e.surface !== 'desktop') return null
      const { Svg } = $.ui.resolve(e)
      return face('more-face', MORE_WIDTH, 0, <Svg source={chevronSvg(isOpen, isSliding)} alt="" width={CHEVRON.width} height={CHEVRON.height} />)
    }
    const button = (one: Step) => {
      if (e.surface !== 'desktop') {
        if (busy) return <Text dimColor>{`[ ${LABELS[one]}… ]`}</Text>
        return (
          <Box key="split" flexDirection="row" columnGap={1} flexShrink={0}>
            <Button key={one} label={LABELS[one]} variant="primary" onPress={() => press(one)} />
            {isOpen && menuItems()}
            {hasMenu && <Button key="more" label={isOpen ? '›' : '‹'} onPress={toggle} />}
          </Box>
        )
      }
      if (busy) {
        // Hollow, with the pulsing dot: pressed, and on its way.
        return (
          <Box key="busy" {...FACE} paddingY={LINE} width={BUTTON_WIDTH + (hasMenu ? SPLIT + MORE_WIDTH : 0)} columnGap={GAP} flexShrink={0} borderColor="inactive">
            <Text wrap="truncate">{LABELS[one]}</Text>
            {pulse()}
          </Box>
        )
      }
      return (
        // One shape: the border and the color are around every part, and a line divides them. It grows as the
        // menu opens, and the part that closes the menu stays at its end, under the pointer.
        <Box key="split" {...FACE} columnGap={0} paddingY={0} flexShrink={0} overflow="hidden" borderColor="text" backgroundColor="text">
          <Button key={one} label={LABELS[one]} plain onPress={() => press(one)}>
            {face('main-face', BUTTON_WIDTH, LINE, <Text color="inverseText" wrap="truncate">{LABELS[one]}</Text>)}
          </Button>
          {hasMenu && menu()}
          {hasMenu && divider()}
          {hasMenu && (
            <Button key="more" label={isOpen ? 'Close the menu' : 'More actions'} plain onPress={toggle}>
              {chevron()}
            </Button>
          )}
        </Box>
      )
    }

    const status = () => {
      if (!shown) return null
      return (
        <Box key="pull" {...(isDesktop ? { ...PILL, ...pullStyle(toneOf(blocker)) } : { flexShrink: 0 })}>
          {pullIcon()}
          {/* The text's own color, not a link's: the icon and the pill carry the status. */}
          <Link href={shown.url} label={label}>
            <Text color="text">{label}</Text>
          </Link>
          {PASSING.has(blocker) && pulse()}
        </Box>
      )
    }

    if (!isDesktop) {
      // Plain text, kept together behind a rule: the right edge holds the band's own control.
      return (
        <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2} paddingX={1}>
          {figures()}
          {segments.length > 0 && (shown || step) && <Text dimColor>│</Text>}
          {status()}
          {step && button(step)}
        </Box>
      )
    }
    // Usage at the left, the PR or the button at the right. The pills get small, all together, to make room.
    // Where even small ones do not fit, the line wraps.
    return (
      <Box width="100%" flexDirection="row">
        <Box key="row" flexGrow={1} flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={1} rowGap={0.5} paddingX={1}>
          {figures()}
          {(shown || step) && <Box key="free" flexGrow={1} />}
          {status()}
          {step && button(step)}
        </Box>
      </Box>
    )
  })
}
