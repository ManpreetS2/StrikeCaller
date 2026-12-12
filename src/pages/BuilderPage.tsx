import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTechniquesByCategory, lookupTechnique, techniqueDisplayName } from '../data/techniques'
import { MAX_COMBO_LENGTH, validateTechniqueSequence } from '../engines/comboValidator'
import { useApp } from '../context/useApp'
import { createDefaultWorkout } from '../data/defaults'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { CategoryVisual, SportVisual } from '../components/visual'
import { primeTrainingAudio } from '../utils/primeAudio'
import { useOnceAction } from '../hooks/useOnceAction'
import {
  clampRepeatCount,
  clampTechniqueIds,
  MAX_REPEAT_COUNT,
  MIN_REPEAT_COUNT,
  tryCustomComboToRuntime,
  validateCustomComboSemantics,
} from '../utils/customCombo'
import type { CustomCombo, MartialArt, TechniqueCategory } from '../types'
import { categoriesForSport, isMartialArt, martialArtLabel, MARTIAL_ART_ORDER } from '../utils/martialArt'

function categoriesFor(art: MartialArt): TechniqueCategory[] {
  return categoriesForSport(art)
}

function techniqueSupportsArt(techniqueId: string, art: MartialArt): boolean {
  return lookupTechnique(techniqueId)?.martialArts.includes(art) ?? false
}

export function BuilderPage() {
  const {
    customCombos,
    upsertCustomCombo,
    removeCustomCombo,
    preferences,
    updatePreferences,
  } = useApp()
  const navigate = useNavigate()
  const [builderArt, setBuilderArt] = useState<MartialArt>(preferences.martialArt)
  const [sportFilter, setSportFilter] = useState<MartialArt | 'all'>('all')
  const categories = categoriesFor(builderArt)
  const [title, setTitle] = useState('My combo')
  const [sequence, setSequence] = useState<string[]>(['jab', 'cross'])
  const [category, setCategory] = useState<TechniqueCategory>('punch')
  const [editingId, setEditingId] = useState<string | null>(null)
  /** Locked martial art while editing an existing combo */
  const [editingArt, setEditingArt] = useState<MartialArt | null>(null)
  const [repeatCount, setRepeatCount] = useState(3)
  const [notice, setNotice] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const activeArt = editingArt ?? builderArt

  useEffect(() => {
    const migrated = customCombos.filter((c) => c.migrated)
    if (migrated.length && !preferences.customComboMigrationNoticeShown) {
      setNotice(
        'Custom combos now support up to eight techniques. Longer saved combos were trimmed to the first eight.',
      )
      updatePreferences({ customComboMigrationNoticeShown: true })
    }
  }, [customCombos, preferences.customComboMigrationNoticeShown, updatePreferences])

  useEffect(() => {
    if (!categories.includes(category)) {
      setCategory('punch')
    }
  }, [activeArt, categories, category])

  const validation = useMemo(() => validateTechniqueSequence(sequence), [sequence])
  const palette = getTechniquesByCategory(category, activeArt).filter((t) =>
    t.martialArts.includes(activeArt),
  )
  const atMax = sequence.length >= MAX_COMBO_LENGTH

  const filteredSaved = customCombos.filter((c) => {
    if (sportFilter === 'all') return true
    return (c.martialArt ?? 'muay-thai') === sportFilter
  })

  const addTechnique = (id: string) => {
    if (!techniqueSupportsArt(id, activeArt)) {
      setSaveError(`That technique is not available for ${martialArtLabel(activeArt)}.`)
      return
    }
    setSaveError(null)
    setSequence((prev) => {
      if (prev.length >= MAX_COMBO_LENGTH) return prev
      return [...prev, id]
    })
  }

  const trainCombo = useOnceAction(async (combo: CustomCombo) => {
    const runtime = tryCustomComboToRuntime(combo)
    if (!runtime) {
      const semantic = validateCustomComboSemantics(combo)
      setSaveError(semantic.ok ? 'This combo is invalid and cannot be trained.' : semantic.message)
      return
    }
    const repeats = clampRepeatCount(combo.repeatCount)
    const queue = Array.from({ length: repeats }, () => ({
      ...runtime,
      techniques: [...runtime.techniques],
    }))
    const config = createDefaultWorkout({
      martialArt: runtime.martialArt,
      mode: 'custom',
      stance: preferences.stance,
      difficulty: preferences.experience,
      callStyle: preferences.callStyle,
      pace: preferences.pace,
      customPaceMultiplier: preferences.customPaceMultiplier,
      timingMultipliers: preferences.timingMultipliers,
      sessionDurationSec: Math.max(60, repeats * 20),
      roundDurationSec: Math.max(60, repeats * 20),
      rounds: 1,
      customComboId: combo.id,
      repeatCount: repeats,
      finishWhenQueueEmpty: true,
      speech: { ...preferences.speech, callStyle: preferences.callStyle },
      sound: preferences.sound,
      sideTerminology: preferences.sideTerminology,
      resumeBehavior: preferences.resumeBehavior,
      minimalMode: preferences.preferMinimalMode,
      showNextTechnique: !preferences.preferMinimalMode,
      categories:
        runtime.martialArt === 'boxing'
          ? ['punch', 'defense', 'movement', 'counter']
          : ['punch', 'kick', 'teep', 'defense', 'movement'],
      includeKnees: runtime.martialArt !== 'boxing',
      includeElbows: false,
      includeHeadKicks: false,
      includeClinch: false,
    })
    const primed = await primeTrainingAudio({ musicFriendly: preferences.speech.musicFriendly })
    setSaveError(null)
    navigate('/session', { state: { config, comboQueue: queue, audioPrimed: primed.ok } })
  })

  const save = useOnceAction(() => {
    if (!validation.valid || sequence.length === 0 || sequence.length > MAX_COMBO_LENGTH) return
    const semantic = validateCustomComboSemantics({ techniqueIds: sequence, martialArt: activeArt })
    if (!semantic.ok) {
      setSaveError(semantic.message)
      return
    }
    setSaveError(null)
    const now = Date.now()
    const martialArt: MartialArt = editingArt ?? activeArt
    const combo: CustomCombo = {
      id: editingId ?? `custom-${now}`,
      title: title.trim() || 'Custom combo',
      techniqueIds: clampTechniqueIds(sequence),
      createdAt: editingId
        ? (customCombos.find((c) => c.id === editingId)?.createdAt ?? now)
        : now,
      updatedAt: now,
      favorite: false,
      repeatCount: clampRepeatCount(repeatCount),
      martialArt,
    }
    upsertCustomCombo(combo)
    setEditingId(combo.id)
    setEditingArt(martialArt)
  })

  const startEdit = (combo: CustomCombo) => {
    const art: MartialArt = isMartialArt(combo.martialArt) ? combo.martialArt : 'muay-thai'
    setEditingId(combo.id)
    setEditingArt(art)
    setBuilderArt(art)
    setTitle(combo.title)
    setSequence(clampTechniqueIds(combo.techniqueIds))
    setRepeatCount(clampRepeatCount(combo.repeatCount))
    setSaveError(null)
    setCategory('punch')
  }

  const resetBuilder = () => {
    setSequence(['jab', 'cross'])
    setTitle('My combo')
    setEditingId(null)
    setEditingArt(null)
    setRepeatCount(3)
    setBuilderArt(preferences.martialArt)
    setSaveError(null)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-start gap-4">
        <div className="icon-well" aria-hidden>
          <SportVisual art={activeArt} size="md" />
        </div>
        <div>
          <h1 className="display text-3xl sm:text-5xl">Custom Combo Builder</h1>
          <p className="mt-2 max-w-2xl text-[var(--text-muted)]">
            Tap techniques into a sequence (max {MAX_COMBO_LENGTH}). Invalid transitions are explained before you can
            save. Building for {martialArtLabel(activeArt)}.
          </p>
        </div>
      </header>

      {notice && (
        <p className="rounded-lg border border-[var(--warning)] p-3 text-sm" role="status">
          {notice}
        </p>
      )}

      {!editingArt && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Builder martial art">
          {MARTIAL_ART_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={`chip ${builderArt === id ? 'chip-active' : ''}`}
              aria-pressed={builderArt === id}
              onClick={() => {
                setBuilderArt(id)
                updatePreferences({ martialArt: id })
                setSequence((prev) => prev.filter((tid) => techniqueSupportsArt(tid, id)))
              }}
            >
              {martialArtLabel(id)}
            </button>
          ))}
        </div>
      )}

      {editingArt && (
        <p className="text-sm text-[var(--text-muted)]" role="status">
          Editing a {martialArtLabel(editingArt)} combo — martial art is locked on save.
        </p>
      )}

      <div className="field max-w-md">
        <label htmlFor="combo-title">Combo title</label>
        <input id="combo-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <section className="panel p-4" aria-label="Current sequence">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Sequence</h2>
          <p className="text-sm font-semibold tabular-nums" aria-live="polite">
            {sequence.length} / {MAX_COMBO_LENGTH} techniques
          </p>
        </div>
        <ol className="flex flex-wrap items-center gap-2">
          {sequence.map((id, index) => {
            const name = techniqueDisplayName(id)
            return (
              <li key={`${id}-${index}`} className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setSequence((prev) => prev.filter((_, i) => i !== index))}
                  aria-label={`Remove ${name}`}
                >
                  {name} ×
                </button>
                {index < sequence.length - 1 && <span aria-hidden>→</span>}
              </li>
            )
          })}
        </ol>
        {atMax && (
          <p className="mt-3 text-sm font-semibold text-[var(--accent-text)]" role="status">
            Maximum combo length reached
          </p>
        )}
        {!validation.valid && (
          <ul className="mt-3 space-y-1 text-sm text-[var(--accent-text)]" role="alert">
            {validation.issues
              .filter((i) => i.severity === 'error')
              .map((issue) => (
                <li key={`${issue.code}-${issue.index}-${issue.message}`}>{issue.message}</li>
              ))}
          </ul>
        )}
        {saveError && (
          <p className="mt-3 text-sm text-[var(--accent-text)]" role="alert">
            {saveError}
          </p>
        )}
      </section>

      <div role="tablist" aria-label="Technique categories" className="flex flex-wrap gap-2">
        {categories.map((cat, index) => (
          <button
            key={cat}
            type="button"
            role="tab"
            id={`builder-tab-${cat}`}
            aria-selected={category === cat}
            aria-controls="builder-tabpanel"
            tabIndex={category === cat ? 0 : -1}
            className={`btn ${category === cat ? 'btn-primary' : ''}`}
            onClick={() => setCategory(cat)}
            onKeyDown={(e) => {
              let nextIndex: number | null = null
              if (e.key === 'ArrowRight') nextIndex = (index + 1) % categories.length
              else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + categories.length) % categories.length
              else if (e.key === 'Home') nextIndex = 0
              else if (e.key === 'End') nextIndex = categories.length - 1
              if (nextIndex === null) return
              e.preventDefault()
              const nextCat = categories[nextIndex]!
              setCategory(nextCat)
              document.getElementById(`builder-tab-${nextCat}`)?.focus()
            }}
          >
            <span className="mr-2 inline-flex" aria-hidden>
              <CategoryVisual category={cat} size={22} />
            </span>
            {cat}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="builder-tabpanel"
        aria-labelledby={`builder-tab-${category}`}
        tabIndex={0}
        className="flex flex-wrap gap-2"
      >
        {palette.map((tech) => (
          <button
            key={tech.id}
            type="button"
            className="btn !min-h-11"
            disabled={atMax}
            onClick={() => addTechnique(tech.id)}
          >
            {tech.name}
          </button>
        ))}
      </div>

      <div className="field max-w-xs">
        <label htmlFor="repeat-count">Repeat count</label>
        <input
          id="repeat-count"
          type="number"
          min={MIN_REPEAT_COUNT}
          max={MAX_REPEAT_COUNT}
          value={repeatCount}
          aria-label="Repeat count"
          onChange={(e) => setRepeatCount(clampRepeatCount(Number(e.target.value)))}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!validation.valid || sequence.length === 0 || sequence.length > MAX_COMBO_LENGTH}
          onClick={() => void save()}
        >
          Save combo
        </button>
        <button type="button" className="btn" onClick={resetBuilder}>
          Reset builder
        </button>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Saved custom combos</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter saved combos by sport">
            {(
              [
                ['all', 'All'],
                ...MARTIAL_ART_ORDER.map((id) => [id, martialArtLabel(id)] as const),
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${sportFilter === id ? 'chip-active' : ''}`}
                aria-pressed={sportFilter === id}
                onClick={() => setSportFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {saveError && (
          <p className="mb-3 text-sm text-[var(--accent-text)]" role="alert">
            {saveError}
          </p>
        )}
        {filteredSaved.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No custom combos yet.</p>
        ) : (
          <ul className="space-y-3">
            {filteredSaved.map((combo) => (
              <li key={combo.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">
                    {combo.title}
                    {combo.migrated ? ' · migrated' : ''}
                    <span className="ml-2 text-xs font-normal text-[var(--text-dim)]">
                      {martialArtLabel(isMartialArt(combo.martialArt) ? combo.martialArt : 'muay-thai')}
                    </span>
                  </p>
                  <p className="text-sm text-[var(--text-muted)]">
                    {combo.techniqueIds.map((id) => techniqueDisplayName(id)).join(' → ')}
                    {' · '}
                    {clampRepeatCount(combo.repeatCount)} reps
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
                  <button type="button" className="btn btn-primary !min-h-12" onClick={() => void trainCombo(combo)}>
                    Train Combo
                  </button>
                  <button type="button" className="btn !min-h-11" onClick={() => startEdit(combo)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger !min-h-11" onClick={() => setDeleteId(combo.id)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {deleteId && (
        <ConfirmDialog
          title="Delete custom combo?"
          confirmLabel="Delete"
          danger
          onConfirm={() => {
            const deletedId = deleteId
            removeCustomCombo(deletedId)
            setDeleteId(null)
            if (deletedId && deletedId === editingId) {
              resetBuilder()
            }
          }}
          onCancel={() => setDeleteId(null)}
        >
          This removes the saved combo from this device. This cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}
