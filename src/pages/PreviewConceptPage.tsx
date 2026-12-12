import { useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Clock,
  Dumbbell,
  Flame,
  Layers,
  Pause,
  Play,
  Radio,
  Shield,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react'
import { getComboStats } from '../data/combos'
import { useApp } from '../context/useApp'
import { martialArtLabel } from '../utils/martialArt'
import type { MartialArt } from '../types'

type ConceptScreenId = 'home' | 'train' | 'session' | 'stats' | 'builder'

const SCREENS: { id: ConceptScreenId; label: string; badge: string }[] = [
  { id: 'home', label: '1. Home Lobby', badge: 'FIGHT CARD' },
  { id: 'train', label: '2. Train Setup', badge: 'CAMP CONFIG' },
  { id: 'session', label: '3. Active Session', badge: 'CORNER HUD' },
  { id: 'stats', label: '4. Progress Stats', badge: 'TELEMETRY' },
  { id: 'builder', label: '5. Combo Builder', badge: 'SEQUENCE LAB' },
]

const SAMPLE_CALLS: Record<
  MartialArt,
  { code: string; call: string; detail: string; next: string }
> = {
  'muay-thai': {
    code: 'MT-04',
    call: 'JAB · CROSS · SWITCH KICK',
    detail: 'Step left on entry, whip lead shin through the rib line, reset guard high.',
    next: 'TEEP · CROSS · HOOK · LOW KICK',
  },
  boxing: {
    code: 'BX-09',
    call: 'DOUBLE JAB · CROSS · SLIP RIGHT · UPPERCUT',
    detail: 'Snap the lead hand twice, slip outside the counter, drive rear uppercut.',
    next: 'JAB · BODY HOOK · STEP ANGLE · CROSS',
  },
  'mma-striking': {
    code: 'MM-07',
    call: 'LEVEL FEINT · OVERHAND · KNEE · CHECK',
    detail: 'Show shot threat high, angle off cage centerline, exit behind high forearm.',
    next: 'CALF KICK · JAB · CROSS · SPRAWL RESET',
  },
}

const BUILDER_GROUPS = [
  {
    id: 'punches',
    label: 'Punches',
    tokens: ['Jab (1)', 'Cross (2)', 'Lead Hook (3)', 'Rear Uppercut (6)', 'Overhand'],
  },
  {
    id: 'kicks',
    label: 'Kicks & Knees',
    tokens: ['Switch Kick', 'Low Kick', 'Front Teep', 'Step-In Knee', 'Check'],
  },
  {
    id: 'defense',
    label: 'Defense & Angles',
    tokens: ['Slip Left', 'Slip Right', 'Roll Under', 'Pivot Out', 'L-Step Reset'],
  },
] as const

/**
 * Isolated owner-review UI/UX concept prototype ("Ringside Broadcast").
 * Uses static/read-only illustrative data so core engines, timers, speech, and storage remain untouched.
 */
export function PreviewConceptPage() {
  const { preferences } = useApp()
  const stats = getComboStats()
  const [activeScreen, setActiveScreen] = useState<ConceptScreenId>('home')
  const [previewSport, setPreviewSport] = useState<MartialArt>(preferences.martialArt)
  const [selectedIntensity, setSelectedIntensity] = useState<'sharp' | 'championship' | 'burnout'>('championship')
  const [sessionPaused, setSessionPaused] = useState(false)
  const [builderTab, setBuilderTab] = useState<(typeof BUILDER_GROUPS)[number]['id']>('punches')
  const [sequence, setSequence] = useState<string[]>(['Jab (1)', 'Cross (2)', 'Switch Kick'])

  const sample = SAMPLE_CALLS[previewSport]

  const onScreenTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = -1
    if (e.key === 'ArrowRight') next = (index + 1) % SCREENS.length
    else if (e.key === 'ArrowLeft') next = (index - 1 + SCREENS.length) % SCREENS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = SCREENS.length - 1
    if (next < 0) return
    e.preventDefault()
    const id = SCREENS[next]!.id
    setActiveScreen(id)
    document.getElementById(`concept-tab-${id}`)?.focus()
  }

  const onBuilderTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = -1
    if (e.key === 'ArrowRight') next = (index + 1) % BUILDER_GROUPS.length
    else if (e.key === 'ArrowLeft') next = (index - 1 + BUILDER_GROUPS.length) % BUILDER_GROUPS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = BUILDER_GROUPS.length - 1
    if (next < 0) return
    e.preventDefault()
    const id = BUILDER_GROUPS[next]!.id
    setBuilderTab(id)
    document.getElementById(`concept-builder-tab-${id}`)?.focus()
  }

  const currentGroup = BUILDER_GROUPS.find((g) => g.id === builderTab) ?? BUILDER_GROUPS[0]

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="panel flex flex-wrap items-center justify-between gap-3 border-[var(--accent)]/40 bg-[color-mix(in_srgb,var(--accent)_8%,var(--bg-panel))] p-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-text)]">
              <Radio size={13} aria-hidden /> Ringside Broadcast Concept
            </span>
            <span className="text-xs font-medium text-[var(--text-dim)]">
              Isolated UI/UX Preview · No side-effects on live workout state
            </span>
          </div>
          <h1 className="display text-3xl sm:text-5xl">Design Concept Preview</h1>
          <p className="max-w-2xl text-sm text-[var(--text-muted)]">
            Representative desktop &amp; mobile screens exploring sharper telemetry typography, broadcast corner hierarchy, and zero-clutter round pacing in dark and light themes.
          </p>
        </div>
        <Link to="/more" className="btn btn-secondary shrink-0">
          <ArrowLeft size={16} aria-hidden /> Back to Tools
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="Concept preview screens"
        className="flex flex-wrap gap-2"
      >
        {SCREENS.map((screen, idx) => {
          const active = activeScreen === screen.id
          return (
            <button
              key={screen.id}
              id={`concept-tab-${screen.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="concept-preview-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => setActiveScreen(screen.id)}
              onKeyDown={(e) => onScreenTabKeyDown(e, idx)}
              className={`btn ${active ? 'chip-active !border-[var(--accent)]' : 'btn-secondary'}`}
            >
              <span>{screen.label}</span>
            </button>
          )
        })}
      </div>

      <section
        id="concept-preview-panel"
        role="tabpanel"
        aria-labelledby={`concept-tab-${activeScreen}`}
        className="panel space-y-5 p-4 sm:p-6"
      >
        {activeScreen === 'home' && (
          <div className="space-y-5">
            <div className="home-hero rounded-xl p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-text)]">
                  MAIN EVENT · {martialArtLabel(previewSport).toUpperCase()}
                </span>
                <span className="font-mono text-xs text-[var(--text-dim)]">
                  {stats.total} LOCAL COMBOS READY
                </span>
              </div>
              <h2 className="display mt-2 text-3xl sm:text-5xl">
                {martialArtLabel(previewSport)} Fight Camp
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[var(--text-muted)]">
                Adaptive spoken cue pacing, crisp work-rest bell cadence, and instant combo recall without touching the screen between rounds.
              </p>

              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Preview martial art">
                {(['muay-thai', 'boxing', 'mma-striking'] as const).map((sport) => (
                  <button
                    key={sport}
                    type="button"
                    onClick={() => setPreviewSport(sport)}
                    className={`chip ${previewSport === sport ? 'chip-active' : ''}`}
                    aria-pressed={previewSport === sport}
                  >
                    {martialArtLabel(sport)}
                  </button>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveScreen('session')}
                  className="btn btn-primary"
                >
                  <Play size={16} aria-hidden /> Preview Active Round HUD
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScreen('train')}
                  className="btn btn-secondary"
                >
                  <SlidersHorizontal size={16} aria-hidden /> Configure Bout
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="panel-elevated rounded-lg p-4">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--text-dim)]">
                  FEATURED CALL
                </p>
                <p className="mt-1 font-semibold text-[var(--text)]">{sample.call}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{sample.detail}</p>
              </div>
              <div className="panel-elevated rounded-lg p-4">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--text-dim)]">
                  CORNER CADENCE
                </p>
                <p className="mt-1 flex items-center gap-2 font-semibold text-[var(--text)]">
                  <Clock size={16} className="text-[var(--accent-2-text)]" aria-hidden /> 5 × 3:00 min rounds
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  45s active rest · 150ms early cue lead
                </p>
              </div>
              <div className="panel-elevated rounded-lg p-4">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--text-dim)]">
                  VOICE TELEMETRY
                </p>
                <p className="mt-1 flex items-center gap-2 font-semibold text-[var(--text)]">
                  <Volume2 size={16} className="text-[var(--success)]" aria-hidden /> Local WebSpeech Ready
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Offline-first · zero audio uploads
                </p>
              </div>
            </div>
          </div>
        )}

        {activeScreen === 'train' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent-2-text)]">
                  SCREEN 2 · BOUT SETUP
                </p>
                <h2 className="display text-2xl sm:text-4xl">Ringside Camp Configuration</h2>
              </div>
              <span className="rounded-md bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-xs text-[var(--text-muted)]">
                PRESET: {selectedIntensity.toUpperCase()}
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {(
                [
                  {
                    id: 'sharp',
                    title: 'Technical Crisp',
                    meta: '3 × 2:00 · 3.2s intervals',
                    desc: 'Clean footwork exits and textbook defensive shells.',
                  },
                  {
                    id: 'championship',
                    title: 'Championship Pace',
                    meta: '5 × 3:00 · 2.1s intervals',
                    desc: 'Variable 3–5 strike chains with reactive slips.',
                  },
                  {
                    id: 'burnout',
                    title: 'Volume Surge',
                    meta: '6 × 2:00 · 1.5s intervals',
                    desc: 'High-output pressure chains for conditioning blocks.',
                  },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedIntensity(tier.id)}
                  aria-pressed={selectedIntensity === tier.id}
                  className={`interactive-card panel min-h-28 p-4 text-left ${
                    selectedIntensity === tier.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : ''
                  }`}
                >
                  <span className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent-2-text)]">
                    {tier.meta}
                  </span>
                  <span className="mt-1 block text-lg font-semibold text-[var(--text)]">{tier.title}</span>
                  <span className="mt-1 block text-sm text-[var(--text-muted)]">{tier.desc}</span>
                </button>
              ))}
            </div>

            <div className="panel-elevated flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <Dumbbell size={20} className="text-[var(--accent-text)]" aria-hidden />
                <div>
                  <p className="font-semibold text-[var(--text)]">Sticky Corner Summary</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {martialArtLabel(previewSport)} · Stance: Orthodox · Defensive counters enabled
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveScreen('session')}
                className="btn btn-primary"
              >
                <Sparkles size={16} aria-hidden /> Preview Round HUD
              </button>
            </div>
          </div>
        )}

        {activeScreen === 'session' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" aria-hidden />
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-text)]">
                  ROUND 02 / 05 · WORK
                </span>
              </div>
              <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--text)]">
                01:42
              </span>
            </div>

            <div className="home-hero rounded-xl p-6 text-center sm:p-8">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--text-dim)]">
                CURRENT CALL · CODE {sample.code}
              </p>
              <p className="display mt-3 text-4xl leading-tight tracking-[0.04em] sm:text-6xl">
                {sample.call}
              </p>
              <p className="mx-auto mt-3 max-w-lg text-sm text-[var(--text-muted)]">{sample.detail}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-panel)] px-3.5 py-1.5 text-xs text-[var(--text-muted)]">
                <span className="font-mono uppercase text-[var(--accent-2-text)]">ON DECK</span>
                <span>{sample.next}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3" role="toolbar" aria-label="Preview session transport">
              <button
                type="button"
                onClick={() => setSessionPaused((p) => !p)}
                className="btn btn-primary min-w-36"
              >
                {sessionPaused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
                {sessionPaused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setPreviewSport((prev) =>
                    prev === 'muay-thai' ? 'boxing' : prev === 'boxing' ? 'mma-striking' : 'muay-thai',
                  )
                }
                className="btn btn-secondary"
              >
                <SkipForward size={16} aria-hidden /> Cycle Sport Cue
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('stats')}
                className="btn btn-ghost"
              >
                <Square size={16} aria-hidden /> End to Telemetry
              </button>
            </div>
          </div>
        )}

        {activeScreen === 'stats' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent-2-text)]">
                  SCREEN 4 · CORNER TELEMETRY
                </p>
                <h2 className="display text-2xl sm:text-4xl">Training Volume &amp; Cadence</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--success)]">
                <Flame size={15} aria-hidden /> ILLUSTRATIVE SAMPLE
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="panel-elevated rounded-lg p-4">
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-dim)]">Weekly Minutes</p>
                <p className="display mt-1 text-3xl tabular-nums">142 MIN</p>
              </div>
              <div className="panel-elevated rounded-lg p-4">
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-dim)]">Rounds Completed</p>
                <p className="display mt-1 text-3xl tabular-nums">38 ROUNDS</p>
              </div>
              <div className="panel-elevated rounded-lg p-4">
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-dim)]">Top Called Lead</p>
                <p className="display mt-1 text-3xl">SWITCH KICK</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {[
                { label: 'Muay Thai', pct: 52, mins: '74m' },
                { label: 'Boxing', pct: 31, mins: '44m' },
                { label: 'MMA Striking', pct: 17, mins: '24m' },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-[minmax(4.5rem,7.5rem)_1fr_auto] items-center gap-3">
                  <span className="min-w-0 text-sm text-[var(--text-muted)] [overflow-wrap:anywhere]">
                    {row.label}
                  </span>
                  <div className="h-3 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-dim)]">
                    {row.mins}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeScreen === 'builder' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent-2-text)]">
                  SCREEN 5 · SEQUENCE LAB
                </p>
                <h2 className="display text-2xl sm:text-4xl">Tactical Combo Strip</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-dim)]">
                <Layers size={15} aria-hidden /> {sequence.length} MOVES STAGED
              </span>
            </div>

            <div className="panel-elevated flex flex-wrap items-center gap-2 rounded-lg p-3">
              {sequence.map((step, i) => (
                <button
                  key={`${step}-${i}`}
                  type="button"
                  onClick={() => setSequence((prev) => prev.filter((_, idx) => idx !== i))}
                  aria-label={`Remove ${step} at slot ${i + 1}`}
                  className="chip chip-active"
                >
                  <span className="font-mono text-xs">{i + 1}.</span> {step} ×
                </button>
              ))}
              {sequence.length === 0 && (
                <span className="text-sm text-[var(--text-dim)]">Tap techniques below to stage a chain.</span>
              )}
            </div>

            <div role="tablist" aria-label="Preview builder technique groups" className="flex flex-wrap gap-2">
              {BUILDER_GROUPS.map((group, idx) => {
                const active = builderTab === group.id
                return (
                  <button
                    key={group.id}
                    id={`concept-builder-tab-${group.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="concept-builder-panel"
                    tabIndex={active ? 0 : -1}
                    onClick={() => setBuilderTab(group.id)}
                    onKeyDown={(e) => onBuilderTabKeyDown(e, idx)}
                    className={`chip ${active ? 'chip-active' : ''}`}
                  >
                    {group.label}
                  </button>
                )
              })}
            </div>

            <div
              id="concept-builder-panel"
              role="tabpanel"
              aria-labelledby={`concept-builder-tab-${currentGroup.id}`}
              className="flex flex-wrap gap-2"
            >
              {currentGroup.tokens.map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => setSequence((prev) => (prev.length < 7 ? [...prev, tok] : prev))}
                  className="chip"
                >
                  + {tok}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-dim)]">
        <span className="inline-flex items-center gap-1.5">
          <Shield size={14} aria-hidden />
          <Activity size={14} aria-hidden />
          <BarChart3 size={14} aria-hidden /> Ringside Broadcast preview uses local theme tokens &amp; zero network calls.
        </span>
        <Link to="/" className="underline underline-offset-2 hover:text-[var(--text)]">
          Return to live StrikeCaller app
        </Link>
      </div>
    </div>
  )
}
