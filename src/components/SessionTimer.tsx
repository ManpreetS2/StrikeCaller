import { memo } from 'react'
import { formatClock } from '../utils/format'
import { type TimerVisualState } from './sessionTimerState'

const LABELS: Record<TimerVisualState, string> = {
  countdown: 'Countdown',
  work: 'Work',
  'warn-30': 'Final 30 seconds',
  'warn-10': 'Final 10 seconds',
  rest: 'Rest',
  paused: 'Paused',
}

export const SessionTimer = memo(function SessionTimer({
  timeRemainingMs,
  state,
  announce = false,
  totalMs = null,
}: {
  timeRemainingMs: number
  state: TimerVisualState
  /** Only announce phase labels, not every tick. */
  announce?: boolean
  /** Full length of the current phase; draws a decorative chrono track when known. */
  totalMs?: number | null
}) {
  const remaining =
    totalMs && totalMs > 0 ? Math.min(1, Math.max(0, timeRemainingMs / totalMs)) : null
  return (
    <div className={`session-timer session-timer-${state}`} data-state={state}>
      <p className="session-timer-label" aria-live={announce ? 'polite' : undefined} aria-atomic="true">
        {LABELS[state]}
      </p>
      <p className="session-timer-clock mono tabular-nums" aria-hidden>
        {formatClock(timeRemainingMs)}
      </p>
      {remaining !== null ? (
        <span className="session-timer-track" aria-hidden>
          <span className="session-timer-fill" style={{ transform: `scaleX(${remaining})` }} />
        </span>
      ) : null}
      <span className="sr-only">
        {LABELS[state]} {formatClock(timeRemainingMs)} remaining
      </span>
    </div>
  )
})
