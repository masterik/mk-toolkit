import { expect, mock, test } from 'claude-code/testing'

const NOW = Date.UTC(2026, 11, 28, 12)
const PROPS = {
  hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100,
  scroll: { offset: 0, bodyRows: 10 }, view: {},
}

type World = {
  status: string
  /** `git status` with every untracked file listed; absent when it says the same. */
  allFiles?: string
  pulls: object[] | null
  hasMore: boolean
  counts: string
  target: string
  hooksPath: string | null
  hasHook: boolean
  commands: string[]
  push: { exitCode: number; stderr: string }
  usage: object
  autoFix: boolean | null
  store: Record<string, unknown>
  /** Runs once, just before the next write: another session's own write. */
  beforeWrite: (() => void) | null
}

const node = {
  number: 98, url: 'https://github.com/o/r/pull/98', isDraft: false, isCrossRepository: false,
  mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN', reviewDecision: null, headRefOid: 'a1',
  reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [{ isResolved: true }] },
  commits: { nodes: [{ commit: { statusCheckRollup: { state: 'SUCCESS' } } }] },
}

/** Stands for the engine, git and gh beneath the mod. */
function engine(on: any, change: Partial<World> = {}) {
  const world: World = {
    status: '# branch.oid a1\n# branch.head feat/x\n', pulls: [node], hasMore: false, counts: '1\t0\n', target: 'refs/remotes/origin/feat/x',
    hooksPath: null, hasHook: false, commands: ['mkit:commit', 'mkit:create-pr', 'mkit:finish'],
    push: { exitCode: 0, stderr: '' }, usage: {}, autoFix: null, store: {}, beforeWrite: null, ...change,
  }
  const seen = { argv: [] as string[], ran: [] as string[], prompts: [] as any[], toasts: [] as string[], looked: [] as string[] }
  clock = mock.clock(on, { now: NOW })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
  on('session.usage', () => ({
    value: { startedAt: NOW, context: { tokens: 84_000, window: 200_000, percent: 42 }, rateLimits: [], ...world.usage },
  }))
  on('session.measure', (_: any, e: any) => ({ changed: e.changed }))
  // A value's version is its place among all the values the key had.
  const versions: unknown[] = [undefined]
  const versionOf = (value: unknown) => {
    if (!versions.includes(value)) versions.push(value)
    return versions.indexOf(value)
  }
  on('store.get', (_: any, e: any) => {
    const value = world.store[e.key]
    return e.isVersioned ? { value, version: versionOf(value) } : { value }
  })
  on('store.set', (_: any, e: any) => {
    const other = world.beforeWrite
    world.beforeWrite = null
    other?.()
    const isSet = e.ifVersion === undefined || e.ifVersion === versionOf(world.store[e.key])
    if (isSet) world.store[e.key] = e.value
    return { value: e.ifVersion === undefined ? undefined : { isSet, version: versionOf(world.store[e.key]) } }
  })
  on('ui.invalidate', () => ({ value: undefined }))
  on('ui.toast', (_: any, e: any) => { seen.toasts.push(e.text); return { value: undefined } })
  on('command.list', () => ({ value: world.commands.map(name => ({ name, description: '', source: 'plugin' })) }))
  on('session.state', (_: any, e: any) => ({ status: e.status }))
  on('tool.call', () => ({ result: {} }))
  on('command.run', (_: any, e: any) => { seen.ran.push([e.command, e.args].filter(Boolean).join(' ')); return { text: '' } })
  on('prompt.submit', (_: any, e: any) => { seen.prompts.push(e); return { text: e.text } })
  on('mcp.call', (_: any, e: any) => {
    seen.argv.push(`${e.server} ${e.tool} ${e.args.url}`)
    if (world.autoFix === null) throw new Error('no such server')
    return { value: { content: [{ type: 'text', text: JSON.stringify({ monitor: { auto_fix: world.autoFix } }) }], isError: false } }
  })
  on('fs.exists', (_: any, e: any) => { seen.looked.push(e.path); return { value: world.hasHook } })
  on('process.run', (_: any, e: any) => {
    const line = e.argv.join(' ')
    seen.argv.push(line)
    const answer = (stdout: string | null) => ({ value: { exitCode: stdout === null ? 1 : 0, stdout: stdout ?? '', stderr: '' } })
    if (line.startsWith('git status')) return answer(line.endsWith('--untracked-files=all') ? world.allFiles ?? world.status : world.status)
    if (line.startsWith('gh api')) {
      const repository = { defaultBranchRef: { name: 'main' }, merged: { nodes: [] }, open: { pageInfo: { hasNextPage: world.hasMore }, nodes: world.pulls } }
      return answer(world.pulls && JSON.stringify({ data: { repository } }))
    }
    if (line.includes('--left-right')) return answer(world.counts)
    if (line.includes('%(push)')) return answer(`origin\t${world.target}\n`)
    if (line.startsWith('git for-each-ref')) return answer('refs/remotes/origin/main\n')
    if (line.startsWith('git rev-list')) return answer('2\n')
    if (line.includes('--git-common-dir')) return answer('/repo\n/repo/.git\n')
    if (line.includes('core.hooksPath')) return answer(world.hooksPath)
    if (line === 'git push') return { value: { stdout: '', ...world.push } }
    throw new Error(`unexpected command: ${line}`)
  })
  return { seen, world }
}

let clock: ReturnType<typeof mock.clock>

async function draw($: any, surface = 'desktop', props = {}, answer = '') {
  const mount = () => $.ui.mount({ plugin: 'cockpit', surface, component: 'AbovePrompt', props: { ...PROPS, ...props } })
  // The first drawing starts the reading; the end of a turn waits for a fresh one.
  await (await mount()).unmount()
  await $.turn.complete({ answer, reason: 'answer', turnId: 't', durationMs: 1, isAborted: false })
  // The hook leaves the reading running, so a turn never waits on git or gh.
  await clock.settle()
  return mount()
}
const button = async (ui: any) => (await ui.find({ type: 'Button' }))?.props?.label
const links = async (ui: any): Promise<string[]> => (await ui.findAll({ type: 'Link' })).map((one: any) => one.props.label)
/** The PR's pill, not the link in the button's menu. */
const pill = async (ui: any) => (await links(ui)).find(label => label.startsWith('#'))
const start = ($: any) => $.session.start({ cwd: '/repo', surface: 'desktop', isInteractive: true })

test('the row shows the usage and Finish, which stands in for the PR, on the desktop and the terminal', async ($, on) => {
  const { seen } = engine(on)
  await start($)
  for (const surface of ['desktop', 'terminal']) {
    const ui = await draw($, surface)
    expect((await ui.find({ type: 'Text', text: '84k' }))?.text).toBe('84k')
    expect(await pill(ui)).toBe(undefined)
    expect(await button(ui)).toBe('Finish')
    await ui.unmount()
  }
  const ui = await draw($)
  await ui.press({ key: 'finish' })
  expect(seen.ran).toEqual(['mkit:finish'])
})

test('no row on VS Code or mobile, and nothing runs before a row is drawn', async ($, on) => {
  const { seen } = engine(on)
  await start($)
  await clock.advance(20_000)
  for (const surface of ['vscode', 'mobile']) {
    const ui = await draw($, surface)
    expect(await button(ui)).toBe(undefined)
    await ui.unmount()
  }
  expect(seen.argv).toEqual([])
})

test('an untracked folder shows Commit only for files of this checkout', async ($, on) => {
  const head = '# branch.oid a1\n# branch.head feat/x\n'
  const { world } = engine(on, { status: `${head}? .claude/\n`, allFiles: `${head}? .claude/worktrees/w/\n` })
  await start($)
  const ui = await draw($)
  expect(await button(ui)).toBe('Finish')
  await ui.unmount()
  world.allFiles = `${head}? .claude/worktrees/w/\n? .claude/new.txt\n`
  expect(await button(await draw($))).toBe('Commit')
})

test('Commit shows no size and runs the skill', async ($, on) => {
  const { seen } = engine(on, { status: '# branch.oid a1\n# branch.head feat/x\n? new.txt\n' })
  await start($)
  const ui = await draw($)
  expect(await button(ui)).toBe('Commit')
  await ui.press({ key: 'commit' })
  expect(seen.ran).toEqual(['mkit:commit'])
})

test('the button hides while Claude works; the pill stays', async ($, on) => {
  engine(on)
  await start($)
  const ui = await draw($, 'desktop', { isWorking: true })
  expect(await button(ui)).toBe(undefined)
  expect(await pill(ui)).toBe('#98 ready')
})

test('the button hides while a prompt waits on the person', async ($, on) => {
  engine(on)
  await start($)
  await $.session.state({ status: 'waiting', waitingFor: 'input needed' })
  expect(await button(await draw($))).toBe(undefined)
  await $.session.state({ status: 'idle' })
  expect(await button(await draw($))).toBe('Finish')
})

test('a skill that ends its turn with a question keeps the button hidden until it is done', async ($, on) => {
  const { world } = engine(on, { pulls: [] })
  const ask = 'Title: Add x\n\n**Create this PR?**'
  await start($)
  // A question alone hides nothing: no skill asked it.
  expect(await button(await draw($, 'desktop', {}, ask))).toBe('Create PR')

  await ($.command as any).run({ command: 'mkit:create-pr' })
  expect(await button(await draw($, 'desktop', {}, ask))).toBe(undefined)
  // A step the skill does on its way is not offered either.
  world.status += '? new.txt\n'
  expect(await button(await draw($, 'desktop', {}, ask))).toBe(undefined)
  world.status = '# branch.oid a1\n# branch.head feat/x\n'
  // The PR is there: the next question is about something else.
  world.pulls = [node]
  expect(await button(await draw($, 'desktop', {}, 'Archive the session?'))).toBe('Finish')
})

test('a skill that ends without a question gives the button back', async ($, on) => {
  engine(on, { pulls: [] })
  await start($)
  await draw($)
  await $.tool.call({ tool: 'Skill', skill: 'mkit:create-pr' })
  // The desktop app's next-step box holds the question; the answer's text does not.
  await $.tool.call({ tool: 'mcp__ccd_turn__wrap_up', ask: 'Create this PR?', recap: '' })
  expect(await button(await draw($))).toBe(undefined)
  expect(await button(await draw($, 'desktop', {}, 'Not created.'))).toBe('Create PR')
})

test('a dot pulses while CI runs, on the desktop', async ($, on) => {
  const { world } = engine(on)
  const pulse = async (surface: string) => {
    const drawings = await ((await draw($, surface)) as any).findAll({ type: 'Svg' })
    return drawings.find((svg: any) => svg.props.alt === 'In progress') ?? null
  }
  await start($)
  expect(await pulse('desktop')).toBe(null)
  world.pulls = [{ ...node, commits: { nodes: [{ commit: { statusCheckRollup: { state: 'PENDING' } } }] } }]
  expect((await pulse('desktop'))?.props?.source).toContain('animation:dot')
  // The dot comes last, after the PR's icon.
  const alts = (await ((await draw($)) as any).findAll({ type: 'Svg' })).map((svg: any) => svg.props.alt)
  expect(alts.slice(-2)).toEqual(['Pull request: CI running', 'In progress'])
  expect(await pulse('terminal')).toBe(null)
})

test("the PR's icon takes the status's color", async ($, on) => {
  const { world } = engine(on)
  await start($)
  const icon = async () => {
    const drawings = await ((await draw($)) as any).findAll({ type: 'Svg' })
    return drawings.find((svg: any) => /^Pull request/.test(svg.props.alt))?.props
  }
  // Finish shows in its place.
  expect(await icon()).toBe(undefined)
  world.pulls = [{ ...node, isDraft: true }]
  expect(await icon()).toMatchObject({ alt: 'Pull request: draft' })
  expect((await icon()).source).toContain('#8a8a8a')
  world.pulls = [{ ...node, mergeable: 'CONFLICTING' }]
  expect((await icon()).source).toContain('#d64545')
  const ui: any = await draw($)
  expect(await pill(ui)).toBe('#98 conflict')
  expect((await ui.find({ type: 'Text', text: '#98 conflict' }))?.props?.color).toBe('text')
})

test('every desktop button is drawn as wide as the longest label', async ($, on) => {
  const { world } = engine(on)
  await start($)
  const width = async () => {
    return (await ((await draw($)) as any).find({ type: 'Box', key: 'main-face' }))?.props.width
  }
  expect(await width()).toBe(13)
  world.status += '? new.txt\n'
  expect(await width()).toBe(13)
})

test('without mkit its buttons hide, and Fix CI stays', async ($, on) => {
  const { world } = engine(on, { commands: [] })
  await start($)
  expect(await button(await draw($))).toBe(undefined)
  world.pulls = [{ ...node, commits: { nodes: [{ commit: { statusCheckRollup: { state: 'FAILURE' } } }] } }]
  expect(await button(await draw($))).toBe('Fix CI')
})

test('a failed gh is not "no PR"', async ($, on) => {
  const { world } = engine(on, { pulls: [] })
  await start($)
  expect(await button(await draw($))).toBe('Create PR')
  world.pulls = null
  expect(await button(await draw($))).toBe(undefined)
})

test("a stranger's PR from a branch of the same name is not this branch's", async ($, on) => {
  engine(on, { pulls: [{ ...node, isCrossRepository: true, headRefOid: 'zz' }], counts: '2\t3\n' })
  await start($)
  const ui = await draw($)
  expect(await pill(ui)).toBe(undefined)
  expect(await button(ui)).toBe('Create PR')
})

test('Fix CI and Fix comments send a prompt', async ($, on) => {
  const { seen, world } = engine(on, {
    pulls: [{ ...node, commits: { nodes: [{ commit: { statusCheckRollup: { state: 'FAILURE' } } }] } }],
  })
  await start($)
  await (await draw($)).press({ key: 'fix-ci' })
  world.pulls = [{ ...node, reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [{ isResolved: false }] } }]
  await clock.advance(1_000)
  const ui = await draw($)
  expect(await pill(ui)).toBe(undefined)
  await ui.press({ key: 'comments' })
  expect(seen.prompts.length).toBe(2)
  expect(seen.prompts[0].text).toMatch(/failing CI on PR #98/)
  expect(seen.prompts[1].text).toMatch(/leave the thread open/)
})

test('Fix CI hides while Auto-fix is on, and the PR shows', async ($, on) => {
  const FAILED = { ...node, commits: { nodes: [{ commit: { statusCheckRollup: { state: 'FAILURE' } } }] } }
  const { seen, world } = engine(on, { pulls: [FAILED], autoFix: true })
  await start($)
  const ui = await draw($)
  expect(await button(ui)).toBe(undefined)
  expect(await pill(ui)).toBe('#98 CI failed')
  // Switched off in the app: noticed with the next look at the checkout.
  world.autoFix = false
  await clock.advance(5_000)
  expect(await button(await draw($))).toBe('Fix CI')
  // Outside the app nobody answers, so the button stays.
  world.autoFix = null
  expect(await button(await draw($))).toBe('Fix CI')
  // Asked only about a failed check.
  world.pulls = [node]
  await draw($)
  const asked = () => seen.argv.filter(one => one.startsWith('ccd_pr get_status https')).length
  const before = asked()
  expect(before > 0).toBe(true)
  await clock.advance(20_000)
  expect(asked()).toBe(before)
})

const DIRTY = '# branch.oid a1\n# branch.head feat/x\n? new.txt\n'
const THREAD = { ...node, reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [{ isResolved: false }] } }
const labels = async (ui: any) => (await ui.findAll({ type: 'Button' })).map((one: any) => one.props.label)

test('a press opens the menu inside the button, and a second one closes it', async ($, on) => {
  const { seen } = engine(on, { status: DIRTY, pulls: [THREAD] })
  await start($)
  for (const [surface, closed, open] of [['desktop', 'More actions', 'Close the menu'], ['terminal', '‹', '›']]) {
    const shown = async () => {
      const ui = await draw($, surface)
      return { ui, labels: await labels(ui), links: await links(ui) }
    }
    let now = await shown()
    expect(now).toMatchObject({ labels: ['Commit', closed], links: [] })
    await now.ui.press({ key: 'more' })
    now = await shown()
    expect(now).toMatchObject({ labels: ['Commit', 'Fix comments', open], links: ['Open PR #98'] })
    await now.ui.press({ key: 'more' })
    await clock.advance(1_000)
    expect((await shown()).labels).toEqual(['Commit', closed])
  }
  await (await draw($)).press({ key: 'more' })
  await (await draw($)).press({ key: 'comments' })
  expect(seen.prompts.length).toBe(1)
  expect(seen.ran).toEqual([])
})

test('the menu slides: its Client sets the width, and the items stay until it is closed', async ($, on) => {
  engine(on, { status: DIRTY, pulls: [THREAD] })
  await start($)
  const mount = (): any => $.ui.mount({ plugin: 'cockpit', surface: 'desktop', component: 'AbovePrompt', props: PROPS } as any)
  await (await draw($)).unmount()
  const ui = await mount()
  const state = async () => ({
    goal: (await ui.find({ type: 'Client', key: 'slide' })).props.props.width,
    width: (await ui.find({ type: 'Box', key: 'menu' })).props.width,
    items: (await labels(ui)).includes('Fix comments'),
  })
  // 'Fix comments' and 'Open PR #98 ↗', each with the line before it.
  const full = 14 + 15 + 0.25
  expect(await state()).toEqual({ goal: 0, width: undefined, items: false })
  await ui.press({ key: 'more' })
  await ui.redraw(PROPS)
  expect(await state()).toEqual({ goal: full, width: undefined, items: true })
  await clock.advance(1_000)
  await ui.redraw(PROPS)
  expect(await state()).toEqual({ goal: full, width: full, items: true })
  await ui.press({ key: 'more' })
  await ui.redraw(PROPS)
  expect(await state()).toEqual({ goal: 0, width: undefined, items: true })
  await clock.advance(1_000)
  await ui.redraw(PROPS)
  expect(await state()).toEqual({ goal: 0, width: undefined, items: false })
})

test('the slide moves by frames, turns back midway, and jumps for a person who asked for less motion', async ($, on) => {
  engine(on, { status: DIRTY, pulls: [THREAD] })
  await start($)
  await (await draw($)).unmount()
  const ui: any = await $.ui.mount({ plugin: 'cockpit', surface: 'desktop', component: 'AbovePrompt', props: PROPS } as any)
  const width = async () => (await ui.drawn({ in: 'slide' })).props.width
  const press = async () => {
    await ui.press({ key: 'more' })
    await ui.redraw(PROPS)
  }
  expect(await width()).toBe(0)
  await press()
  const seen = [await width()]
  for (let frame = 0; frame < 5; frame += 1) {
    await ui.advance(16)
    seen.push(await width())
  }
  // Wider with every frame, from nothing.
  expect(seen[0]).toBe(0)
  expect(seen.every((one, i) => i === 0 || one > seen[i - 1])).toBe(true)
  const midway = seen.at(-1)
  await press()
  await ui.advance(16)
  expect((await width()) < midway && (await width()) > 0).toBe(true)
  await ui.advance(300)
  expect(await width()).toBe(0)
  await ui.setMotionReduced(true)
  await press()
  expect(await width()).toBe(29.25)
})

test('the pills get small for the open menu', async ($, on) => {
  engine(on, { status: DIRTY, pulls: [THREAD] })
  await start($)
  const details = async () => (await (await draw($, 'desktop', { bodyColumns: 50 })).find({ type: 'Text', text: /^of 200k$/ })) !== undefined
  expect(await details()).toBe(true)
  await (await draw($)).press({ key: 'more' })
  await clock.advance(1_000)
  expect(await details()).toBe(false)
})

test('the pills change size along with the menu, and are never too wide on the way', async ($, on) => {
  engine(on, { status: DIRTY, pulls: [THREAD], usage: LIMITS })
  await start($)
  const props = { ...PROPS, bodyColumns: 110 }
  await (await draw($, 'desktop', props)).unmount()
  const ui: any = await $.ui.mount({ plugin: 'cockpit', surface: 'desktop', component: 'AbovePrompt', props } as any)
  const said = async () => (await ui.find({ type: 'Text', text: /^of 200k$/ })) !== undefined
  const width = async (key: string) => (await ui.drawn({ in: key })).props.width
  const parts = ['slide', 'slide-context', 'slide-cache', 'slide-hours', 'slide-week', 'bar-slide-hours', 'bar-slide-week']
  const press = async () => {
    await ui.press({ key: 'more' })
    await ui.redraw(props)
  }
  // At rest the text has its own width.
  expect([await said(), await width('slide-context')]).toEqual([true, 0])

  for (const isOpening of [true, false]) {
    await press()
    // The text stays until the window has closed on it.
    expect(await said()).toBe(true)
    const frames: number[][] = []
    for (let frame = 0; frame < 14; frame += 1) {
      frames.push(await Promise.all(parts.map(width)))
      await ui.advance(16)
    }
    const [menu, context] = [0, 1].map(part => frames.map(frame => frame[part] ?? 0))
    const isRising = (values: number[]) => values.every((one, i) => i === 0 || one >= (values[i - 1] ?? 0))
    expect(isRising(isOpening ? menu! : [...menu!].reverse())).toBe(true)
    expect(isRising(isOpening ? [...context!].reverse() : context!)).toBe(true)
    // What one side gains, the other has given up: no frame is wider than both ends.
    const total = frames.map(frame => frame.reduce((sum, one) => sum + one, 0))
    expect(Math.max(...total) <= Math.max(total[0]!, total.at(-1)!) + 0.001).toBe(true)
    await clock.advance(1_000)
    await ui.redraw(props)
    expect(await said()).toBe(!isOpening)
  }
})

test('a button with nothing else to offer has no menu', async ($, on) => {
  engine(on, { status: DIRTY, commands: ['mkit:commit'], pulls: null })
  await start($)
  expect(await labels(await draw($))).toEqual(['Commit'])
})

test('Create PR has a menu too: a draft, a review, and a merge without a PR', async ($, on) => {
  const { seen } = engine(on, { pulls: [], commands: ['mkit:create-pr', 'mkit:finish', 'mkit:review'] })
  await start($)
  const ran = { 'draft-pr': 'mkit:create-pr as a draft', review: 'mkit:review', merge: 'mkit:finish' }
  for (const [key, command] of Object.entries(ran)) {
    await (await draw($)).press({ key: 'more' })
    const ui = await draw($)
    expect(await labels(ui)).toEqual(['Create PR', 'Draft PR', 'Review', 'Merge locally', 'Close the menu'])
    await ui.press({ key })
    expect(seen.ran.at(-1)).toBe(command)
    await clock.advance(1_000)
  }
})

test('Finish has the PR in its menu', async ($, on) => {
  engine(on)
  await start($)
  await (await draw($)).press({ key: 'more' })
  const ui = await draw($)
  expect(await labels(ui)).toEqual(['Finish', 'Close the menu'])
  expect(await links(ui)).toEqual(['Open PR #98'])
})

test('the menu closes when Claude works or the next step changes', async ($, on) => {
  const { world } = engine(on, { status: DIRTY, pulls: [THREAD] })
  await start($)
  await (await draw($)).press({ key: 'more' })
  await (await draw($, 'desktop', { isWorking: true })).unmount()
  expect(await labels(await draw($))).toEqual(['Commit', 'More actions'])
  await (await draw($)).press({ key: 'more' })
  world.status = '# branch.oid a1\n# branch.head feat/x\n'
  expect(await labels(await draw($))).toEqual(['Fix comments', 'More actions'])
})

test('a button lights under the pointer, and shows a press before it goes', async ($, on) => {
  engine(on)
  await start($)
  const ui: any = await draw($)
  // One shape holds both parts, and each part has its own tint. A found Box leaves its own hover out; its parent's children carry it.
  const whole = await ui.find({ type: 'Box', key: 'split' })
  expect(whole.props).toMatchObject({ backgroundColor: 'text', overflow: 'hidden' })
  const parts = whole.children.filter((part: any) => part.type === 'Button').map((part: any) => part.children[0])
  expect(parts.map((part: any) => part.props.key)).toEqual(['main-face', 'more-face'])
  for (const part of parts) expect(part.hover?.backgroundColor).toMatch(/^rgba/)
  await ui.press({ key: 'finish' })
  await ui.unmount()
  const mount = (): any => $.ui.mount({ plugin: 'cockpit', surface: 'desktop', component: 'AbovePrompt', props: PROPS } as any)
  const busy = await mount()
  expect(await busy.find({ type: 'Box', key: 'busy' })).toBeDefined()
  // It takes no second press.
  expect(await labels(busy)).toEqual([])
  await busy.unmount()
  await clock.advance(1_000)
  const after = await mount()
  expect(await after.find({ type: 'Box', key: 'busy' })).toBe(undefined)
})

const UNPUSHED = { pulls: [{ ...node, headRefOid: 'a0' }] }

test('Push runs a plain git push and reads GitHub again', async ($, on) => {
  const { seen } = engine(on, UNPUSHED)
  await start($)
  const ui = await draw($)
  const asked = seen.argv.filter(one => one.startsWith('gh')).length
  await ui.press({ key: 'push' })
  expect(seen.argv.filter(one => /git push/.test(one))).toEqual(['git push'])
  expect(seen.toasts).toEqual(['Pushed to origin/feat/x'])
  expect(seen.argv.filter(one => one.startsWith('gh')).length).toBe(asked + 1)
})

test('Push refuses a target that is not the branch', async ($, on) => {
  const { seen, world } = engine(on, UNPUSHED)
  await start($)
  // The second one only ends in the branch's name.
  for (const target of ['origin/main', 'origin/archive/feat/x']) {
    world.target = `refs/remotes/${target}`
    await (await draw($)).press({ key: 'push' })
    expect(seen.toasts.at(-1)).toBe(`Not pushed: git would push to ${target}`)
  }
  world.target = ''
  await (await draw($)).press({ key: 'push' })
  expect(seen.toasts.at(-1)).toBe('Not pushed: this branch has no push target')
  expect(seen.argv.includes('git push')).toBe(false)
})

test('a rejected push says why', async ($, on) => {
  const stderr = 'To github.com:o/r\n ! [rejected] feat/x -> feat/x (fetch first)\nerror: failed to push'
  const { seen } = engine(on, { ...UNPUSHED, push: { exitCode: 1, stderr } })
  await start($)
  await (await draw($)).press({ key: 'push' })
  expect(seen.toasts).toEqual(['Push failed: ! [rejected] feat/x -> feat/x (fetch first)'])
})

test('with a pre-push hook, Claude pushes: git runs without hooks here', async ($, on) => {
  // A worktree's own setting wins over the repository's; the engine's switch, at `command`, is not a setting.
  // A folder's name can hold a tab.
  const hooksPath = 'local\t.local\nworktree\t.hus\tky\ncommand\t/dev/null\n'
  const { seen } = engine(on, { ...UNPUSHED, hooksPath, hasHook: true })
  await start($)
  await (await draw($)).press({ key: 'push' })
  expect(seen.argv.includes('git push')).toBe(false)
  expect(seen.looked).toEqual(['/repo/.hus\tky/pre-push'])
  expect(seen.prompts[0].text).toMatch(/pre-push hook runs/)
})

test('the checkout is read every 5 seconds, GitHub every 60', async ($, on) => {
  const { seen } = engine(on)
  await start($)
  await draw($)
  const count = (start: string) => seen.argv.filter(one => one.startsWith(start)).length
  const [git, gh] = [count('git status'), count('gh')]
  await clock.advance(55_000)
  expect(count('git status')).toBe(git + 11)
  expect(count('gh')).toBe(gh)
  await clock.advance(5_000)
  expect(count('gh')).toBe(gh + 1)
})

test('GitHub is read every 10 seconds while CI runs', async ($, on) => {
  const running = { ...node, commits: { nodes: [{ commit: { statusCheckRollup: { state: 'PENDING' } } }] } }
  // An open thread is named first; CI still runs.
  const thread = { pageInfo: { hasNextPage: false }, nodes: [{ isResolved: false }] }
  const { seen, world } = engine(on, { pulls: [{ ...running, reviewThreads: thread }] })
  await start($)
  await draw($)
  const count = () => seen.argv.filter(one => one.startsWith('gh')).length
  const before = count()
  await clock.advance(20_000)
  expect(count()).toBe(before + 2)
  world.pulls = [node]
  await clock.advance(10_000)
  expect(count()).toBe(before + 3)
  // CI is done: back to every minute.
  await clock.advance(55_000)
  expect(count()).toBe(before + 3)
})

test('a failed gh is asked again after a minute; "no PR" is not', async ($, on) => {
  const { seen, world } = engine(on, { pulls: null })
  await start($)
  await draw($)
  const count = () => seen.argv.filter(one => one.startsWith('gh')).length
  const failed = count()
  await clock.advance(55_000)
  expect(count()).toBe(failed)
  world.pulls = []
  await clock.advance(5_000)
  expect(count()).toBe(failed + 1)
  await clock.advance(120_000)
  expect(count()).toBe(failed + 1)
})

test('with more open PRs than were read, "no PR" is not claimed', async ($, on) => {
  engine(on, { pulls: [], hasMore: true })
  await start($)
  expect(await button(await draw($))).toBe(undefined)
})

test('option: no button, and the pill stays', { options: { buttons: false } }, async ($, on) => {
  engine(on)
  await start($)
  const ui = await draw($)
  expect(await button(ui)).toBe(undefined)
  expect(await pill(ui)).toBe('#98 ready')
})

test('option: no GitHub', { options: { github: false } }, async ($, on) => {
  const { seen } = engine(on)
  await start($)
  const ui = await draw($)
  expect(await pill(ui)).toBe(undefined)
  expect(await button(ui)).toBe(undefined)
  expect(seen.argv.some(one => one.startsWith('gh'))).toBe(false)
})

test('each figure is its own pill, as tall as the button', async ($, on) => {
  engine(on, {
    usage: {
      rateLimits: [
        { kind: 'five_hour', percentUsed: 95, resetsAt: new Date(NOW + 3_600_000).toISOString() },
        { kind: 'seven_day', percentUsed: 10, resetsAt: new Date(NOW + 86_400_000).toISOString() },
      ],
      promptCache: { isWarm: true, ttl: '1h', expiresAt: NOW + 3_000_000 },
    },
  })
  await start($)
  const ui: any = await draw($)
  const boxes = await ui.findAll({ type: 'Box' })
  const pills = PILLS(boxes)
  expect(pills.length).toBe(4)
  // A limit near its end takes the alert tint in place of its own.
  expect(pills[2].props.borderColor).toBe('rgba(220,70,70,0.35)')
  // Measured in the app: a button is 28 px, a pill's border 2 px, and a row's "stretch" does nothing.
  const heights = (await ui.findAll({ type: 'Svg' })).map((svg: any) => svg.props.height)
  // Context and cache come first, and have no bar. The button's menu part comes last.
  expect(heights).toEqual([26, 26, 26, 9, 26, 9, 26])
  expect(await ui.find({ type: 'Text', text: '95% used' })).toBeDefined()
})

const PILLS = (boxes: any[]) => boxes.filter(box => /^rgba/.test(box.props?.borderColor ?? ''))

test('the PR is a pill in the color of its status', async ($, on) => {
  const { world } = engine(on, { pulls: [{ ...node, isDraft: true }] })
  await start($)
  const last = async () => PILLS(await ((await draw($)) as any).findAll({ type: 'Box' })).at(-1)?.props
  expect((await last()).borderColor).toBe('rgba(127,127,127,0.35)')
  world.pulls = [{ ...node, mergeable: 'CONFLICTING' }]
  expect((await last()).borderColor).toBe('rgba(220,70,70,0.35)')
})

const LIMITS = {
  rateLimits: [
    { kind: 'five_hour', percentUsed: 12, resetsAt: new Date(NOW + 3_600_000).toISOString() },
    { kind: 'seven_day', percentUsed: 34, resetsAt: new Date(NOW + 86_400_000).toISOString() },
  ],
  promptCache: { isWarm: true, ttl: '1h', expiresAt: NOW + 3_000_000 },
}

/** What a pill can add: each drawing takes a little time, so the times left are not exact. */
const SAID = { window: /^of 200k$/, cache: /^left$/, percent: /^12%$/, reset: /^\d\S* left$/ }
/** The usage pills of a row: what each says, its padding and its bar's width, and the keys of the whole line. */
async function sizes($: any, bodyColumns: number) {
  const ui: any = await draw($, 'desktop', { bodyColumns })
  const children = (await ui.find({ type: 'Box', key: 'row' })).children.filter(Boolean)
  const said: string[] = []
  for (const [name, text] of Object.entries(SAID)) if (await ui.find({ type: 'Text', text })) said.push(name)
  const bars = (await ui.findAll({ type: 'Svg' })).filter((svg: any) => svg.props.height === 9).map((svg: any) => svg.props.width)
  const pills = PILLS(children).map(box => box.props)
  await ui.unmount()
  return { keys: children.map((one: any) => one.props.key), said, bars, pills }
}

test('usage is at the left, and the button or the PR at the right', async ($, on) => {
  const { world } = engine(on, { usage: LIMITS })
  await start($)
  for (const columns of [60, 100, 200]) expect((await sizes($, columns)).keys).toEqual(['context', 'cache', 'hours', 'week', 'free', 'split'])
  world.pulls = [{ ...node, isDraft: true }]
  expect((await sizes($, 200)).keys).toEqual(['context', 'cache', 'hours', 'week', 'free', 'pull'])
  // Alone, usage has nothing to stand apart from.
  world.pulls = null
  expect((await sizes($, 200)).keys).toEqual(['context', 'cache', 'hours', 'week'])
})

test('a session without limits yet shows the ones an earlier session saved', async ($, on) => {
  engine(on, { store: { limits: { at: NOW - 60_000, rateLimits: LIMITS.rateLimits } } })
  await start($)
  const pills = PILLS(await ((await draw($)) as any).findAll({ type: 'Box' }))
  expect(pills.map(box => box.key ?? box.props.key)).toEqual(['context', 'cache', 'hours', 'week'])
  // In grey, all but the context.
  expect(pills.slice(1).map(box => box.props.borderColor)).toEqual(Array(3).fill('rgba(127,127,127,0.35)'))
})

test('the limits are saved, but never over a newer reading', async ($, on) => {
  const { world } = engine(on)
  await start($)
  const measure = (rateLimits: object[]) =>
    $.session.measure({ context: { tokens: 1, window: 200_000, percent: 1 }, rateLimits, changed: ['rateLimits'] } as any)
  const mine = { at: NOW, rateLimits: LIMITS.rateLimits }
  await measure(LIMITS.rateLimits)
  expect(world.store).toEqual({ limits: mine })
  // No reading never replaces the last one.
  await measure([])
  expect(world.store).toEqual({ limits: mine })

  const [newer, older] = [1, -1].map(minutes => ({ at: NOW + minutes * 60_000, rateLimits: [] }))
  world.store.limits = newer
  await measure(LIMITS.rateLimits)
  expect(world.store).toEqual({ limits: newer })
  // Another session writes between the read and the write: only its newer reading stays.
  for (const [other, stays] of [[newer, newer], [older, mine]]) {
    world.store.limits = undefined
    world.beforeWrite = () => { world.store.limits = other }
    await measure(LIMITS.rateLimits)
    expect(world.store).toEqual({ limits: stays })
  }
})

test('all pills are large or small together, and only their content sets their width', async ($, on) => {
  const { world } = engine(on, { usage: LIMITS, pulls: [{ ...node, isDraft: true }] })
  await start($)
  const seen = new Set<boolean>()
  let wasLarge = true
  for (let columns = 240; columns >= 60; columns -= 4) {
    const { said, pills, bars } = await sizes($, columns)
    const isLarge = said.length > 0
    seen.add(isLarge)
    // No size in between, and never large again in a narrower panel.
    expect(said).toEqual(isLarge ? Object.keys(SAID) : [])
    expect(isLarge && !wasLarge).toBe(false)
    wasLarge = isLarge
    if (!isLarge) expect(bars).toEqual([70, 70])
    // The PR's pill too.
    expect(pills.map(({ width, flexGrow, paddingX }) => [width, flexGrow, paddingX])).toEqual(Array(5).fill([undefined, undefined, 1]))
  }
  expect(seen.size).toBe(2)
  // A bar stops growing in a very wide panel.
  world.pulls = null
  expect((await sizes($, 300)).bars).toEqual([100, 100])
})
