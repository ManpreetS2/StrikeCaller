import { useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Flame,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  SlidersHorizontal,
  Square,
  Volume2,
  Zap,
} from 'lucide-react'
import { getComboStats } from '../data/combos'
import { useApp } from '../context/useApp'
import { martialArtLabel } from '../utils/martialArt'
import type { MartialArt } from '../types'

type ConceptId = 'chrono' | 'editorial' | 'kinetic'
type ConceptView = 'hud' | 'home' | 'stats'

const CONCEPTS: { id: ConceptId; label: string; tagline: string }[] = [
  {
    id: 'chrono',
    label: 'Concept 1 · Tactical Chrono',
    tagline: 'Hardware interval instrument · exposed grid, segmented round LEDs, amber tabular stopwatch',
  },
  {
    id: 'editorial',
    label: 'Concept 2 · Corner Nights',
    tagline: 'Editorial fight-card typography · towering headline combos, rule dividers, broadcast cue ribbon',
  },
  {
    id: 'kinetic',
    label: 'Concept 3 · Kinetic Flow',
    tagline: 'Thumb-first mobile sanctuary · SVG cadence ring, calm phase contrast, 56px bottom transport',
  },
]

const VIEWS: { id: ConceptView; label: string }[] = [
  { id: 'hud', label: 'Active Session HUD' },
  { id: 'home', label: 'Home & Quick Start' },
  { id: 'stats', label: 'Telemetry & Stats' },
]

const SPORT_SAMPLES: Record<
  MartialArt,
  {
    code: string
    shortTokens: string[]
    longTokens: string[]
    cue: string
    next: string
    tempo: string
  }
> = {
  'muay-thai': {
    code: 'MT-04',
    shortTokens: ['Jab', 'Cross', 'Switch Kick'],
    longTokens: ['Lead Teep', 'Jab', 'Cross', 'Lead Hook', 'Switch Body Kick', 'Shield Check', 'Pivot Left'],
    cue: 'Step left on entry, whip lead shin through the rib line, reset guard high.',
    next: 'Teep · Cross · Lead Hook · Low Kick',
    tempo: '1.8s cadence · 160ms lead',
  },
  boxing: {
    code: 'BX-09',
    shortTokens: ['Double Jab', 'Cross', 'Slip Right'],
    longTokens: ['Jab', 'Jab', 'Cross', 'Slip Outside', 'Rear Uppercut', 'Lead Hook', 'Pivot Out'],
    cue: 'Snap lead hand twice, slip outside counter, drive rear uppercut upward.',
    next: 'Jab · Body Hook · Angle Out · Cross',
    tempo: '1.5s cadence · 140ms lead',
  },
  'mma-striking': {
    code: 'MM-07',
    shortTokens: ['Feint', 'Overhand', 'Knee'],
    longTokens: ['Level Feint', 'Overhand Right', 'Collar Knee', 'Elbow Exit', 'Shield Check', 'Circle Out', 'Sprawl'],
    cue: 'Show level threat high, angle off fence centerline, exit behind high forearm.',
    next: 'Calf Kick · Jab · Cross · Sprawl',
    tempo: '1.7s cadence · 150ms lead',
  },
}

/**
 * Isolated multi-concept design review studio (/preview-concept).
 * Demonstrates three genuinely distinct visual/interaction architectures using static read-only data
 * while preserving the working training engine, routes, speech synthesis, timers, and storage.
 */
export function PreviewConceptPage() {
  const { preferences } = useApp()
  const stats = getComboStats()

  const [concept, setConcept] = useState<ConceptId>('chrono')
  const [view, setView] = useState<ConceptView>('hud')
  const [sport, setSport] = useState<MartialArt>(preferences.martialArt)
  const [phase, setPhase] = useState<'work' | 'rest'>('work')
  const [paused, setPaused] = useState(false)
  const [stressLongCombo, setStressLongCombo] = useState(false)

  const sample = SPORT_SAMPLES[sport]
  const activeTokens = stressLongCombo ? sample.longTokens : sample.shortTokens
  const activeClock = phase === 'work' ? '01:42' : '00:28'

  const cycleSport = () =>
    setSport((prev) => (prev === 'muay-thai' ? 'boxing' : prev === 'boxing' ? 'mma-striking' : 'muay-thai'))

  const handleTabKeys = <T extends string>(
    e: KeyboardEvent<HTMLButtonElement>,
    items: readonly { id: T }[],
    index: number,
    select: (id: T) => void,
    idPrefix: string,
  ) => {
    let next = -1
    if (e.key === 'ArrowRight') next = (index + 1) % items.length
    else if (e.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    if (next < 0) return
    e.preventDefault()
    const targetId = items[next]!.id
    select(targetId)
    document.getElementById(`${idPrefix}-${targetId}`)?.focus()
  }

  const activeConceptMeta = CONCEPTS.find((c) => c.id === concept) ?? CONCEPTS[0]!

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Studio Controls Header */}
      <header className="panel space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-text)]">
              <Radio size={13} aria-hidden /> UI/UX Exploration Studio · 3 Distinct Concepts
            </p>
            <h1 className="display text-3xl sm:text-5xl">Design Concept Exploration</h1>
            <p className="max-w-2xl text-sm text-[var(--text-muted)]">
              Compare three architecturally distinct directions built for sweaty 1-handed mobile control, distance readability, zero timer jitter, and light/dark WCAG AA contrast. Core app routes remain untouched.
            </p>
          </div>
          <Link to="/more" className="btn btn-secondary shrink-0">
            <ArrowLeft size={16} aria-hidden /> Back to Tools
          </Link>
        </div>

        {/* Concept Architecture Tabs */}
        <div role="tablist" aria-label="Visual concept directions" className="grid gap-2 sm:grid-cols-3">
          {CONCEPTS.map((item, idx) => {
            const selected = concept === item.id
            return (
              <button
                key={item.id}
                id={`studio-concept-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="concept-stage"
                tabIndex={selected ? 0 : -1}
                onClick={() => setConcept(item.id)}
                onKeyDown={(e) => handleTabKeys(e, CONCEPTS, idx, setConcept, 'studio-concept')}
                className={`interactive-card panel flex min-h-14 flex-col justify-between p-3 text-left ${
                  selected ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : ''
                }`}
              >
                <span className="text-sm font-semibold text-[var(--text)]">{item.label}</span>
                <span className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">{item.tagline}</span>
              </button>
            )
          })}
        </div>

        {/* Screen View + Stress Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <div role="tablist" aria-label="Concept screen views" className="flex flex-wrap gap-1.5">
            {VIEWS.map((v, idx) => {
              const active = view === v.id
              return (
                <button
                  key={v.id}
                  id={`studio-view-${v.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="concept-stage"
                  tabIndex={active ? 0 : -1}
                  onClick={() => setView(v.id)}
                  onKeyDown={(e) => handleTabKeys(e, VIEWS, idx, setView, 'studio-view')}
                  className={`chip ${active ? 'chip-active' : ''}`}
                >
                  {v.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPhase((p) => (p === 'work' ? 'rest' : 'work'))}
              className="chip"
              aria-pressed={phase === 'rest'}
            >
              Phase: {phase === 'work' ? 'Work' : 'Rest'}
            </button>
            <button
              type="button"
              onClick={() => setStressLongCombo((s) => !s)}
              className={`chip ${stressLongCombo ? 'chip-active' : ''}`}
              aria-pressed={stressLongCombo}
            >
              {stressLongCombo ? '7-Strike Stress On' : '3-Strike Standard'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Concept Viewport */}
      <section
        id="concept-stage"
        role="tabpanel"
        aria-labelledby={`studio-concept-${concept}`}
        aria-description={activeConceptMeta.tagline}
      >
        {concept === 'chrono' && (
          <ChronoStage
            view={view}
            sport={sport}
            onCycleSport={cycleSport}
            onSelectSport={setSport}
            phase={phase}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onTogglePhase={() => setPhase((p) => (p === 'work' ? 'rest' : 'work'))}
            clock={activeClock}
            sample={sample}
            tokens={activeTokens}
            totalCombos={stats.total}
            onSwitchView={setView}
          />
        )}

        {concept === 'editorial' && (
          <EditorialStage
            view={view}
            sport={sport}
            onCycleSport={cycleSport}
            onSelectSport={setSport}
            phase={phase}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onTogglePhase={() => setPhase((p) => (p === 'work' ? 'rest' : 'work'))}
            clock={activeClock}
            sample={sample}
            tokens={activeTokens}
            totalCombos={stats.total}
            onSwitchView={setView}
          />
        )}

        {concept === 'kinetic' && (
          <KineticStage
            view={view}
            sport={sport}
            onCycleSport={cycleSport}
            onSelectSport={setSport}
            phase={phase}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onTogglePhase={() => setPhase((p) => (p === 'work' ? 'rest' : 'work'))}
            clock={activeClock}
            sample={sample}
            tokens={activeTokens}
            totalCombos={stats.total}
            onSwitchView={setView}
          />
        )}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-dim)]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={14} aria-hidden /> Offline preview only · zero timers, storage, or audio mutated.
        </span>
        <Link to="/" className="underline underline-offset-2 hover:text-[var(--text)]">
          Return to live StrikeCaller app
        </Link>
      </footer>
    </div>
  )
}

interface StageProps {
  view: ConceptView
  sport: MartialArt
  onCycleSport: () => void
  onSelectSport: (art: MartialArt) => void
  phase: 'work' | 'rest'
  paused: boolean
  onTogglePause: () => void
  onTogglePhase: () => void
  clock: string
  sample: (typeof SPORT_SAMPLES)[MartialArt]
  tokens: string[]
  totalCombos: number
  onSwitchView: (v: ConceptView) => void
}

/* ============================================================================
   CONCEPT 1: TACTICAL CHRONO (Hardware Interval Instrument)
   ============================================================================ */
function ChronoStage(p: StageProps) {
  const segments = 12
  const filled = p.phase === 'work' ? 8 : 3

  return (
    <div className="concept-chrono-frame overflow-hidden p-3 sm:p-5">
      {/* Instrument Bezel Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-current/15 pb-3 font-mono text-xs uppercase tracking-[0.14em]">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-xs ${
              p.paused ? 'bg-[var(--warning)]' : p.phase === 'work' ? 'bg-[var(--accent)]' : 'bg-[var(--accent-2)]'
            }`}
            aria-hidden
          />
          <span>UNIT SC-01 // {martialArtLabel(p.sport)}</span>
        </div>
        <span>
          ROUND 02/05 · {p.paused ? 'HOLD' : p.phase.toUpperCase()} · {p.sample.tempo}
        </span>
      </div>

      {p.view === 'hud' && (
        <div className="mt-3 space-y-3">
          {/* Segmented LED Round Bar */}
          <div className="grid grid-cols-12 gap-1" aria-label="Round interval progress bar">
            {Array.from({ length: segments }).map((_, i) => (
              <div
                key={i}
                className={`h-2.5 rounded-[1px] ${
                  i < filled ? 'bg-[var(--warning)]' : 'bg-current/15'
                }`}
              />
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
            {/* Left Hardware Dial Cell */}
            <div className="concept-chrono-cell flex flex-col justify-between p-4 sm:p-5">
              <div className="flex items-center justify-between font-mono text-xs uppercase opacity-75">
                <span>REMAINING</span>
                <span>CODE {p.sample.code}</span>
              </div>
              <p className="concept-chrono-clock my-3 text-6xl font-bold leading-none sm:text-7xl">
                {p.clock}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={p.onTogglePhase}
                  className="concept-tap-target border border-current/25 px-3 py-2 font-mono text-xs uppercase hover:bg-current/10"
                >
                  <RotateCcw size={13} className="mr-1.5 inline" aria-hidden />
                  Flip {p.phase === 'work' ? 'Rest' : 'Work'}
                </button>
              </div>
            </div>

            {/* Right Spoken Call Matrix */}
            <div className="concept-chrono-cell flex flex-col justify-between p-4 sm:p-5">
              <div className="flex items-center justify-between font-mono text-xs uppercase opacity-75">
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 size={14} aria-hidden /> ACTIVE CALL READOUT
                </span>
                <span>{p.tokens.length} STRIKES</span>
              </div>

              <div className="my-4">
                <p className="display text-4xl leading-[1.06] tracking-[0.03em] sm:text-5xl">
                  {p.tokens.join(' · ')}
                </p>
                <p className="mt-2 font-mono text-xs opacity-80">{p.sample.cue}</p>
              </div>

              <div className="border-t border-current/15 pt-2.5 font-mono text-xs uppercase opacity-75">
                NEXT QUEUE: {p.sample.next}
              </div>
            </div>
          </div>

          {/* Hardware Keypad Dock */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1.6fr_1fr_auto]" role="toolbar" aria-label="Chrono transport controls">
            <button
              type="button"
              onClick={p.onTogglePause}
              className="concept-tap-target concept-cta-accent flex items-center justify-center gap-2 rounded-xs px-4 py-3 font-mono text-sm font-bold uppercase tracking-[0.12em]"
            >
              {p.paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
              {p.paused ? 'Resume Bell' : 'Pause Bell'}
            </button>
            <button
              type="button"
              onClick={p.onCycleSport}
              className="concept-tap-target concept-chrono-cell flex items-center justify-center gap-2 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.1em]"
            >
              <SkipForward size={16} aria-hidden /> Cycle Sport
            </button>
            <button
              type="button"
              onClick={() => p.onSwitchView('stats')}
              className="concept-tap-target concept-chrono-cell flex items-center justify-center gap-2 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.1em]"
            >
              <Square size={15} aria-hidden /> End
            </button>
          </div>
        </div>
      )}

      {p.view === 'home' && (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="concept-chrono-cell space-y-4 p-4">
            <p className="font-mono text-xs uppercase tracking-[0.14em] opacity-75">DISCIPLINE SELECTOR</p>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
              {(['muay-thai', 'boxing', 'mma-striking'] as const).map((art) => (
                <button
                  key={art}
                  type="button"
                  onClick={() => p.onSelectSport(art)}
                  aria-pressed={p.sport === art}
                  className={`concept-tap-target border px-3 py-2 font-mono text-xs uppercase ${
                    p.sport === art
                      ? 'border-[var(--warning)] bg-[var(--warning)]/15 font-bold'
                      : 'border-current/25'
                  }`}
                >
                  {martialArtLabel(art)}
                </button>
              ))}
            </div>
            <p className="font-mono text-xs opacity-80">{p.totalCombos} deterministic local sequences armed.</p>
          </div>
          <div className="concept-chrono-cell flex flex-col justify-between gap-4 p-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] opacity-75">ONE-TAP PROGRAM</p>
              <h2 className="display mt-1 text-3xl sm:text-4xl">QUICK CAMP · 5 × 3:00</h2>
            </div>
            <button
              type="button"
              onClick={() => p.onSwitchView('hud')}
              className="concept-tap-target concept-cta-accent flex items-center justify-center gap-2 rounded-xs px-4 py-3 font-mono text-sm font-bold uppercase"
            >
              <Play size={16} aria-hidden /> Launch Chrono HUD
            </button>
          </div>
        </div>
      )}

      {p.view === 'stats' && (
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            { k: 'WEEKLY LOG', v: '142 MIN' },
            { k: 'ROUNDS LOGGED', v: '38 RNDS' },
            { k: 'CONSISTENCY', v: '94% PACE' },
          ].map((stat) => (
            <div key={stat.k} className="concept-chrono-cell p-4">
              <p className="font-mono text-xs uppercase opacity-75">{stat.k}</p>
              <p className="concept-chrono-clock mt-1 text-3xl font-bold">{stat.v}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ============================================================================
   CONCEPT 2: CORNER NIGHTS (Editorial Fight-Card Typography)
   ============================================================================ */
function EditorialStage(p: StageProps) {
  return (
    <div className="concept-editorial-frame p-5 sm:p-7">
      {/* Editorial Masthead Rule */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-current/20 pb-3">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent-text)]">
          MAIN CARD · {martialArtLabel(p.sport).toUpperCase()}
        </span>
        <span className="font-mono text-sm font-semibold tabular-nums">
          R2 / 05 · {p.clock}
        </span>
      </div>

      {p.view === 'hud' && (
        <div className="mt-5 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-text)]">
              <Flame size={13} aria-hidden /> {p.phase === 'work' ? 'WORK PHASE · LIVE CALL' : 'ACTIVE RECOVERY'}
            </span>
            <span className="font-mono text-xs opacity-70">SEQUENCE {p.sample.code}</span>
          </div>

          {/* Towering Monolithic Headline Combo */}
          <div className="space-y-4">
            <h2 className="display text-4xl leading-[0.98] tracking-[0.02em] sm:text-6xl">
              {p.tokens.join(' · ')}
            </h2>
            <p className="max-w-xl text-sm opacity-80">{p.sample.cue}</p>

            {/* Step Ticker Pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              {p.tokens.map((tok, idx) => (
                <span
                  key={`${tok}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1.5 text-xs font-medium"
                >
                  <span className="font-mono text-[11px] font-bold text-[var(--accent-text)]">
                    0{idx + 1}
                  </span>
                  {tok}
                </span>
              ))}
            </div>
          </div>

          {/* Editorial Transport Dock */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-current/15 pt-4">
            <p className="text-xs opacity-75">
              <span className="font-mono font-semibold uppercase text-[var(--accent-2-text)]">UP NEXT </span>
              {p.sample.next}
            </p>
            <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Editorial transport controls">
              <button
                type="button"
                onClick={p.onTogglePause}
                className="concept-tap-target concept-cta-accent rounded-full px-6 py-2.5 text-sm font-semibold"
              >
                {p.paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={p.onCycleSport}
                className="concept-tap-target rounded-full border border-current/25 px-4 py-2.5 text-sm font-medium"
              >
                Cycle Style
              </button>
            </div>
          </div>
        </div>
      )}

      {p.view === 'home' && (
        <div className="mt-5 space-y-5">
          <h2 className="display text-4xl leading-none sm:text-6xl">TONIGHT&apos;S FIGHT CAMP</h2>
          <p className="max-w-lg text-sm opacity-80">
            Zero cluttered panels: pick your rule set, hit the bell, and track clean voice prompts hands-free.
          </p>
          <div className="flex flex-wrap gap-2">
            {(['muay-thai', 'boxing', 'mma-striking'] as const).map((art) => (
              <button
                key={art}
                type="button"
                onClick={() => p.onSelectSport(art)}
                aria-pressed={p.sport === art}
                className={`concept-tap-target rounded-full border px-4 py-2 text-sm font-semibold ${
                  p.sport === art ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]' : 'border-current/25'
                }`}
              >
                {martialArtLabel(art)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => p.onSwitchView('hud')}
            className="concept-tap-target concept-cta-accent inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <Play size={16} aria-hidden /> Step Into Corner
          </button>
        </div>
      )}

      {p.view === 'stats' && (
        <div className="mt-5 space-y-4">
          <h2 className="display text-3xl sm:text-5xl">CAMP SCOREBOARD</h2>
          <div className="divide-y divide-current/15 border-y border-current/15">
            {[
              { name: 'Muay Thai Volume', val: '74m · 18 rounds' },
              { name: 'Boxing Sharpening', val: '44m · 12 rounds' },
              { name: 'MMA Striking Mix', val: '24m · 8 rounds' },
            ].map((row) => (
              <div key={row.name} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="font-medium">{row.name}</span>
                <span className="font-mono opacity-80">{row.val}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ============================================================================
   CONCEPT 3: KINETIC FLOW (Thumb-First Mobile Sanctuary / Emil Kowalski)
   ============================================================================ */
function KineticStage(p: StageProps) {
  const ringDash = 264
  const ringOffset = p.phase === 'work' ? 66 : 198

  return (
    <div className="concept-kinetic-frame p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--success)]">
          <Zap size={14} aria-hidden /> KINETIC FLOW · ONE-HAND MODE
        </span>
        <span className="font-mono opacity-75">{martialArtLabel(p.sport)}</span>
      </div>

      {p.view === 'hud' && (
        <div className="mt-4 space-y-4">
          {/* Calm Cadence Ring + Tabular Countdown */}
          <div className="concept-kinetic-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex items-center gap-4">
              <svg width="64" height="64" viewBox="0 0 100 100" aria-hidden className="shrink-0">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={p.phase === 'work' ? 'var(--success)' : 'var(--accent-2)'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringDash}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.14em] opacity-75">
                  ROUND 2 OF 5 · {p.phase === 'work' ? 'WORK' : 'BREATHE & RESET'}
                </p>
                <p className="font-mono text-4xl font-bold tabular-nums leading-tight sm:text-5xl">
                  {p.clock}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={p.onTogglePhase}
              className="concept-tap-target rounded-full border border-current/25 px-4 py-2 text-xs font-semibold"
            >
              Switch {p.phase === 'work' ? 'to Rest' : 'to Work'}
            </button>
          </div>

          {/* Ultra-legible Combination Focus Surface */}
          <div className="concept-kinetic-card p-5 text-center sm:p-7">
            <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-70">
              LISTEN &amp; STRIKE
            </p>
            <p className="display mt-2 text-3xl leading-snug tracking-[0.03em] sm:text-5xl">
              {p.tokens.join(' · ')}
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs opacity-75">{p.sample.cue}</p>
          </div>

          {/* 56px Thumb-Zone Bottom Deck */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[2fr_1fr_1fr]" role="toolbar" aria-label="Thumb-zone controls">
            <button
              type="button"
              onClick={p.onTogglePause}
              className="concept-tap-target concept-cta-kinetic col-span-2 flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-bold sm:col-span-1"
            >
              {p.paused ? <Play size={20} aria-hidden /> : <Pause size={20} aria-hidden />}
              {p.paused ? 'Tap to Resume' : 'Tap to Pause'}
            </button>
            <button
              type="button"
              onClick={p.onCycleSport}
              className="concept-tap-target concept-kinetic-card flex min-h-14 items-center justify-center gap-1.5 px-3 text-sm font-semibold"
            >
              <SkipForward size={17} aria-hidden /> Next Sport
            </button>
            <button
              type="button"
              onClick={() => p.onSwitchView('stats')}
              className="concept-tap-target concept-kinetic-card flex min-h-14 items-center justify-center gap-1.5 px-3 text-sm font-semibold"
            >
              <SlidersHorizontal size={17} aria-hidden /> Recap
            </button>
          </div>
        </div>
      )}

      {p.view === 'home' && (
        <div className="mt-4 space-y-4">
          <div className="concept-kinetic-card p-5">
            <h2 className="display text-3xl sm:text-5xl">ZERO-LOOK ROUND START</h2>
            <p className="mt-1 text-sm opacity-80">
              Oversized 56px bottom targets keep every primary control beneath your thumb without eye drift.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(['muay-thai', 'boxing', 'mma-striking'] as const).map((art) => (
                <button
                  key={art}
                  type="button"
                  onClick={() => p.onSelectSport(art)}
                  aria-pressed={p.sport === art}
                  className={`concept-tap-target rounded-2xl border px-4 py-2 text-sm font-semibold ${
                    p.sport === art ? 'border-[var(--success)] bg-[var(--success)]/15' : 'border-current/20'
                  }`}
                >
                  {martialArtLabel(art)}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => p.onSwitchView('hud')}
            className="concept-tap-target concept-cta-kinetic flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-bold"
          >
            <Play size={18} aria-hidden /> Open Sanctuary HUD
          </button>
        </div>
      )}

      {p.view === 'stats' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="concept-kinetic-card p-4">
            <p className="inline-flex items-center gap-1.5 text-xs uppercase opacity-75">
              <Activity size={14} aria-hidden /> Session Streak
            </p>
            <p className="display mt-1 text-4xl">6 DAYS</p>
          </div>
          <div className="concept-kinetic-card p-4">
            <p className="text-xs uppercase opacity-75">Local Privacy</p>
            <p className="mt-1 text-sm font-medium">100% browser IndexedDB · {p.totalCombos} combos offline</p>
          </div>
        </div>
      )}
    </div>
  )
}
