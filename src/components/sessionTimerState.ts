import type { SessionPhase, WorkoutConfig } from '../types'

export type TimerVisualState =
  | 'countdown'
  | 'work'
  | 'warn-30'
  | 'warn-10'
  | 'rest'
  | 'paused'

export function resolveTimerState(
  phase: SessionPhase,
  paused: boolean,
  timeRemainingMs: number,
): TimerVisualState {
  if (paused || phase === 'paused') return 'paused'
  if (phase === 'countdown') return 'countdown'
  if (phase === 'rest') return 'rest'
  if (phase === 'work') {
    const sec = Math.ceil(timeRemainingMs / 1000)
    if (sec <= 10) return 'warn-10'
    if (sec <= 30) return 'warn-30'
    return 'work'
  }
  return 'work'
}

/**
 * Display-only: the full length of the current timed phase, so the timer can
 * draw a progress track. Mirrors how the session engine seeds its clock; it
 * never feeds back into timing. Returns null when no fixed length applies.
 */
export function resolvePhaseTotalMs(
  phase: SessionPhase,
  config: Pick<WorkoutConfig, 'mode' | 'roundDurationSec' | 'sessionDurationSec' | 'restDurationSec'>,
): number | null {
  if (phase === 'rest') return config.restDurationSec > 0 ? config.restDurationSec * 1000 : null
  if (phase !== 'work') return null
  const sec =
    config.mode === 'round' || config.mode === 'demo' ? config.roundDurationSec : config.sessionDurationSec
  return sec > 0 ? sec * 1000 : null
}

/** Display-only: number of rounds this workout runs (round mode only has more than one). */
export function resolveTotalRounds(config: Pick<WorkoutConfig, 'mode' | 'rounds'>): number {
  if (config.mode !== 'round' || !Number.isFinite(config.rounds)) return 1
  return Math.max(1, Math.floor(config.rounds))
}
