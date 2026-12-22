import { describe, expect, it } from 'vitest'
import { createDefaultWorkout } from '../data/defaults'
import { computeTrainingStats } from '../engines/statsEngine'
import type { CustomCombo, SessionSummary } from '../types'
import { customComboToRuntime } from '../utils/customCombo'

function trained(combo: CustomCombo, times: number): SessionSummary {
  const now = Date.now()
  return {
    id: 'custom-stats',
    startedAt: now - 60_000,
    endedAt: now,
    martialArt: combo.martialArt!,
    mode: 'custom',
    stance: 'orthodox',
    pace: 'technical',
    totalTrainingMs: 60_000,
    roundsCompleted: 0,
    combinationsCompleted: times,
    techniquesCalled: times * 2,
    techniqueCounts: {},
    techniqueCategoryCounts: {},
    comboIds: Array.from({ length: times }, () => combo.id),
    comboSnapshots: [customComboToRuntime(combo)],
    defenseActions: 0,
    movementActions: 0,
    averagePaceLabel: 'technical',
    dailyDrillCompleted: false,
    cancelled: false,
    favoriteComboIds: [],
    usedCustomCombo: true,
    workoutConfig: createDefaultWorkout({ mode: 'custom', martialArt: combo.martialArt }),
  }
}

const saved = (id: string, martialArt: CustomCombo['martialArt']): CustomCombo => ({
  id,
  title: 'My one two',
  techniqueIds: ['jab', 'cross'],
  createdAt: 1,
  updatedAt: 1,
  favorite: false,
  repeatCount: 3,
  martialArt,
})

describe('custom combo totals on the Stats page', () => {
  it('counts a saved combo as custom and still under its sport', () => {
    const stats = computeTrainingStats([trained(saved('custom-1', 'boxing'), 3)], { range: 'all' })
    expect(stats.customCombosCompleted).toBe(3)
    expect(stats.boxingCombos).toBe(3)
    expect(stats.muayThaiCombos).toBe(0)
  })

  it('counts an imported combo whose ID has no custom prefix', () => {
    const stats = computeTrainingStats([trained(saved('imported-1', 'muay-thai'), 2)], { range: 'all' })
    expect(stats.customCombosCompleted).toBe(2)
    expect(stats.muayThaiCombos).toBe(2)
  })
})
