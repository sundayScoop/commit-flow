import { useRef, useState } from 'react'

/** Where an action stands. `input` is what it was last run with, so a message can name it ("Added x."). */
export type ActionState<Input, Result> =
  | { status: 'idle' }
  | { status: 'running'; input: Input }
  | { status: 'done'; input: Input; result: Result }
  | { status: 'failed'; input: Input; error: unknown }

/** What run() ended in: the 'done' or 'failed' state; null when another run was still going, so nothing ran. */
export type ActionEnd<Input, Result> = Extract<ActionState<Input, Result>, { status: 'done' | 'failed' }> | null

export type ActionOptions<Input, Result> = {
  /** Called after each successful run, e.g. to reload a list. */
  onDone?: (result: Result, input: Input) => void
}

/** What useAction returns. */
export type Action<Input, Result> = ReturnType<typeof useAction<Input, Result>>

/**
 * Runs an async action (a save, a delete...) at most once at a time, and tracks how it went for the view to show.
 * A second run() while one is going (a double click, Enter pressed twice) does nothing.
 *
 *   const save = useAction((name: string) => saveThing(name), { onDone: reload })
 *   <button onClick={() => void save.run(name)} aria-disabled={save.running}>Save</button>
 *   {save.state.status === 'failed' && <p>...</p>}
 */
export function useAction<Input, Result>(action: (input: Input) => Promise<Result>, { onDone }: ActionOptions<Input, Result> = {}) {
  const [state, setState] = useState<ActionState<Input, Result>>({ status: 'idle' })
  // A ref, not `state`: a second click or Enter can arrive before the re-render that would show 'running'.
  const running = useRef(false)

  /** Runs the action. Never rejects: a failure lands in `state` (and in what this resolves with). */
  async function run(input: Input): Promise<ActionEnd<Input, Result>> {
    if (running.current) return null
    running.current = true
    setState({ status: 'running', input })

    let end: NonNullable<ActionEnd<Input, Result>>
    try {
      end = { status: 'done', input, result: await action(input) }
    } catch (error) {
      end = { status: 'failed', input, error }
    } finally {
      running.current = false
    }
    setState(end)
    if (end.status === 'done') onDone?.(end.result, input)
    return end
  }

  return {
    state,
    /** True while a run is going: show it on the button (e.g. "Saving..."). */
    running: state.status === 'running',
    run,
    /** Back to idle, e.g. to clear a message. */
    reset: () => setState({ status: 'idle' }),
  }
}
