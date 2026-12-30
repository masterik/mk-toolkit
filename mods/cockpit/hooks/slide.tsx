import type { ClientModule } from 'claude-code'

// The width of the button's menu while it opens or closes, and of what a pill gains or loses meanwhile. A mod
// redraws ten times a second at most, which would jump; this runs on the app's frame clock. It draws nothing:
// the Box around it is as wide as it is.

const FRAME_MS = 16
/** How long the menu takes to open or close; `barSvg` takes as long. */
const SLIDE_MS = 180

type Run = { at: number; from: number; goal: number; time: number; stop?: () => void }

const easeOut = (time: number) => 1 - (1 - time) ** 3

type Props = {
  width: number
  /** The part of the width something else in the Box takes already. */
  less?: number
  /** The Box has its own width: this keeps up with the width, but takes none. */
  isIdle?: boolean
}

const Slide: ClientModule<Props, { run: Run }> = ({ width, less = 0, isIdle = false }, surface) => {
  const { Box } = surface.elements
  const run: Run = surface.state?.run ?? { at: width, from: width, goal: width, time: 1 }
  if (!surface.state) surface.setState({ run })

  if (width !== run.goal) {
    // From where it is: a second press can come before the first slide ends.
    Object.assign(run, { from: run.at, goal: width, time: 0 })
    if (surface.isMotionReduced) {
      run.stop?.()
      Object.assign(run, { at: width, time: 1, stop: undefined })
    } else {
      run.stop ??= surface.every(FRAME_MS, () => {
        run.time = Math.min(1, run.time + FRAME_MS / SLIDE_MS)
        run.at = run.from + (run.goal - run.from) * easeOut(run.time)
        if (run.time === 1) {
          run.stop?.()
          run.stop = undefined
        }
        surface.setState({ run })
      })
    }
  }
  return <Box width={isIdle ? 0 : Math.max(0, run.at - less)} height={1} />
}

export default Slide
