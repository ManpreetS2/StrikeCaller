import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { SessionTimer } from '../components/SessionTimer'
import { resolvePhaseTotalMs, resolveTotalRounds } from '../components/sessionTimerState'

const base = { mode: 'round', roundDurationSec: 180, sessionDurationSec: 600, restDurationSec: 60 } as const

describe('session timer display helpers', () => {
  it('uses round length for round and demo work, session length otherwise', () => {
    expect(resolvePhaseTotalMs('work', base)).toBe(180_000)
    expect(resolvePhaseTotalMs('work', { ...base, mode: 'demo' })).toBe(180_000)
    expect(resolvePhaseTotalMs('work', { ...base, mode: 'coach' })).toBe(600_000)
  })

  it('uses rest length for rest and has no fixed length for countdown or paused', () => {
    expect(resolvePhaseTotalMs('rest', base)).toBe(60_000)
    expect(resolvePhaseTotalMs('countdown', base)).toBeNull()
    expect(resolvePhaseTotalMs('paused', base)).toBeNull()
    expect(resolvePhaseTotalMs('rest', { ...base, restDurationSec: 0 })).toBeNull()
  })

  it('counts multiple rounds only in round mode', () => {
    expect(resolveTotalRounds({ mode: 'round', rounds: 5 })).toBe(5)
    expect(resolveTotalRounds({ mode: 'coach', rounds: 5 })).toBe(1)
    expect(resolveTotalRounds({ mode: 'round', rounds: Number.NaN })).toBe(1)
  })
})

describe('SessionTimer chrono track', () => {
  it('draws a decorative track scaled to time remaining', () => {
    const { container } = render(<SessionTimer timeRemainingMs={45_000} state="work" totalMs={180_000} />)
    const track = container.querySelector('.session-timer-track')
    expect(track).toHaveAttribute('aria-hidden')
    expect(container.querySelector<HTMLElement>('.session-timer-fill')?.style.transform).toBe('scaleX(0.25)')
  })

  it('omits the track when the phase length is unknown', () => {
    const { container } = render(<SessionTimer timeRemainingMs={3_000} state="countdown" />)
    expect(container.querySelector('.session-timer-track')).toBeNull()
    expect(container.querySelector('.sr-only')).toHaveTextContent('Countdown 0:03 remaining')
  })
})
