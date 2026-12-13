import { useEffect, useLayoutEffect, useRef, useState, useCallback, memo } from 'react'
import { Link, useBlocker, useLocation, useNavigate } from 'react-router-dom'
import { Maximize, Minimize } from 'lucide-react'
import { SessionEngine, type SessionSnapshot } from '../engines/sessionEngine'
import { useApp } from '../context/useApp'
import { ComboDisplay } from '../components/ComboDisplay'
import { CompactComboPath } from '../components/CompactComboPath'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { SessionControlDock } from '../components/SessionControlDock'
import { SessionTimer } from '../components/SessionTimer'
import {
  resolvePhaseTotalMs,
  resolveTimerState,
  resolveTotalRounds,
} from '../components/sessionTimerState'
import { primeTrainingAudio } from '../utils/primeAudio'
import { emptyDailyDrill, parseDailyDrillKey } from '../utils/dailyDrill'
import { parseSessionStartState, type SessionStartState } from '../utils/sessionStart'
import type { SessionPhase, SessionSummary } from '../types'

type SessionUi = Omit<SessionSnapshot, 'timeRemainingMs'>

function uiKey(s: SessionSnapshot): string {
  return [
    s.phase,
    s.round,
    s.paused,
    s.interrupted,
    s.caption,
    s.currentStepIndex,
    s.currentCombo?.id ?? '',
    s.nextTechniqueLabel ?? '',
    s.combinationsCompleted,
    s.techniquesCalled,
    s.canSkipOrRepeat,
    s.wakeLockActive,
    s.speechSupported,
  ].join('|')
}

const CallPanel = memo(function CallPanel({
  caption,
  flash,
  largeText,
  captionsEnabled,
  nextLabel,
  showNext,
  speechSupported,
}: {
  caption: string
  flash: boolean
  largeText: boolean
  captionsEnabled: boolean
  nextLabel: string | null
  showNext: boolean
  speechSupported: boolean
}) {
  return (
    <div className={`session-call panel relative ${flash ? 'call-impact-flash' : ''}`}>
      <div className={`call-impact ${flash ? 'call-impact-flash' : ''}`} aria-hidden />
      <p className="session-call-eyebrow">Current call</p>
      <p
        className={`session-call-text ${largeText ? 'session-call-text-lg' : ''}`}
        aria-live="polite"
        aria-atomic="true"
      >
        {captionsEnabled !== false ? caption || '—' : '·'}
      </p>
      {showNext && nextLabel ? (
        <p className="session-call-next">
          <span className="session-call-next-tag">Next:</span>{' '}
          <span className="session-call-next-label">{nextLabel}</span>
        </p>
      ) : null}
      {!speechSupported && (
        <p className="mt-2 max-w-md text-sm text-[var(--warning)]" role="status">
          Speech synthesis is unavailable in this browser. Follow the on-screen captions and audio tones.
        </p>
      )}
    </div>
  )
})

function SessionUnavailable() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="panel space-y-4 p-5 sm:p-6">
        <h1 className="display text-4xl sm:text-5xl">Session unavailable</h1>
        <p className="text-sm text-[var(--text-muted)] sm:text-base">
          This active session can’t be resumed from this page. Start a new workout to continue training.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link to="/train" className="btn btn-primary">
            Back to Train
          </Link>
          <Link to="/" className="btn">
            Home
          </Link>
        </div>
      </div>
    </div>
  )
}

export function SessionPage() {
  const location = useLocation()
  const parsed = parseSessionStartState(location.state)
  if (!parsed.ok) return <SessionUnavailable />
  return <ActiveSessionPage start={parsed.value} />
}

function ActiveSessionPage({ start }: { start: SessionStartState }) {
  const navigate = useNavigate()
  const { preferences, updatePreferences, addHistory, toggleFavorite, favorites, getDailyDrill, setDailyDrill } =
    useApp()
  const startRef = useRef(start)
  const config = start.config

  const engineRef = useRef<SessionEngine | null>(null)
  const finalizingRef = useRef(false)
  const navigationReleasedRef = useRef(false)
  const navigateOnceRef = useRef(false)
  const endButtonRef = useRef<HTMLButtonElement>(null)
  const minimalToggleRef = useRef<HTMLButtonElement>(null)
  const restoreMinimalFocusRef = useRef(false)
  const lastUiKey = useRef('')
  const lastCaptionRef = useRef<string | null>(null)
  const lastTimerAnnounce = useRef('')
  const finalizeRef = useRef<(cancelled: boolean) => void>(() => {})

  const [preparing, setPreparing] = useState(true)
  const [audioUnavailable, setAudioUnavailable] = useState(false)
  const [timerMs, setTimerMs] = useState(0)
  const [ui, setUi] = useState<SessionUi | null>(null)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [finalizing, setFinalizing] = useState(false)
  const [minimal, setMinimal] = useState(config.minimalMode)
  const [callFlash, setCallFlash] = useState(false)
  const [showWakeTip, setShowWakeTip] = useState(false)
  const [timerAnnounce, setTimerAnnounce] = useState(false)
  // Display-only: remember the last running phase so the timer track survives a pause.
  const [lastRunningPhase, setLastRunningPhase] = useState<SessionPhase | null>(null)
  if (ui && ui.phase !== 'paused' && ui.phase !== lastRunningPhase) setLastRunningPhase(ui.phase)

  const hasMeaningfulProgress = Boolean(
    ui &&
      (ui.techniquesCalled > 0 ||
        ui.combinationsCompleted > 0 ||
        ui.phase === 'work' ||
        ui.phase === 'rest'),
  )

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !navigationReleasedRef.current &&
      (finalizingRef.current || hasMeaningfulProgress) &&
      currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (finalizingRef.current) {
      blocker.reset?.()
      return
    }
    setConfirmEnd(false)
  }, [blocker, blocker.state])

  useEffect(() => {
    let alive = true
    const engine = new SessionEngine(config, { wakeLock: preferences.wakeLock })
    engineRef.current = engine

    const unsub = engine.subscribe((next) => {
      if (!alive) return
      setTimerMs(next.timeRemainingMs)
      const key = uiKey(next)
      if (key !== lastUiKey.current) {
        lastUiKey.current = key
        const { timeRemainingMs: _t, ...rest } = next
        void _t
        setUi(rest)
      }
      if (next.phase === 'summary' && !finalizingRef.current) {
        finalizeRef.current(false)
      }
    })

    ;(async () => {
      let audioFailed = false
      try {
        if (!startRef.current.audioPrimed) {
          setPreparing(true)
          try {
            const primed = await primeTrainingAudio({ musicFriendly: config.speech.musicFriendly })
            audioFailed = !primed.ok
          } catch {
            audioFailed = true
          }
        }
      } finally {
        if (alive) setPreparing(false)
      }
      if (!alive) return
      if (audioFailed) setAudioUnavailable(true)
      await engine.start({
        demo: startRef.current.config.mode === 'demo',
        comboQueue: startRef.current.comboQueue,
      })
    })()

    return () => {
      alive = false
      unsub()
      engine.dispose()
    }
    // Create the engine once for this mount. Restarting would dispose audio,
    // reset round progress, and double-start speech. Latest finalize is read
    // from finalizeRef so session-complete still sees current addHistory.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const captionFlashKey = ui
    ? `${ui.currentCombo?.id ?? ''}:${ui.currentStepIndex}:${ui.caption}`
    : null
  const wakeLockActive = ui?.wakeLockActive
  const sessionPhase = ui?.phase

  useEffect(() => {
    if (captionFlashKey === null) return
    if (lastCaptionRef.current === null) {
      lastCaptionRef.current = captionFlashKey
      return
    }
    if (lastCaptionRef.current === captionFlashKey) return
    lastCaptionRef.current = captionFlashKey
    setCallFlash(true)
    const t = window.setTimeout(() => setCallFlash(false), 420)
    return () => window.clearTimeout(t)
  }, [captionFlashKey])

  useEffect(() => {
    if (!ui) return
    const stateLabel = resolveTimerState(ui.phase, ui.paused, timerMs)
    if (stateLabel === lastTimerAnnounce.current) return
    lastTimerAnnounce.current = stateLabel
    setTimerAnnounce(true)
    const t = window.setTimeout(() => setTimerAnnounce(false), 80)
    return () => window.clearTimeout(t)
  }, [ui, timerMs])

  useEffect(() => {
    if (sessionPhase === undefined || preferences.wakeLockNoticeDismissed) return
    if (preferences.wakeLock && !wakeLockActive && sessionPhase !== 'idle' && sessionPhase !== 'countdown') {
      setShowWakeTip(true)
    }
  }, [wakeLockActive, sessionPhase, preferences.wakeLock, preferences.wakeLockNoticeDismissed])

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (navigationReleasedRef.current) return
      if (!finalizingRef.current && !hasMeaningfulProgress) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [hasMeaningfulProgress])

  const applyDailyPhase = (summary: SessionSummary, cancelled: boolean) => {
    const phase = startRef.current.dailyPhase
    const key = startRef.current.dailyDrillKey
    if (cancelled || !phase || !key) return summary
    const parsed = parseDailyDrillKey(key)
    if (!parsed.ok || parsed.martialArt !== summary.martialArt) return summary
    const existing = getDailyDrill(key)
    const comboId = existing?.comboId || summary.workoutConfig?.selectedComboIds?.[0] || ''
    const base = existing ?? emptyDailyDrill(parsed.civilDate, parsed.martialArt, comboId)
    const next = { ...base, martialArt: parsed.martialArt, dateKey: key, [phase]: true }
    const completed = Boolean(next.slowDone && next.normalDone && next.fightDone)
    setDailyDrill({ ...next, completed })
    return { ...summary, dailyPhase: phase, dailyDrillCompleted: completed }
  }

  const goToSummary = (summary: SessionSummary, persisted: boolean) => {
    if (navigateOnceRef.current) return
    navigateOnceRef.current = true
    navigationReleasedRef.current = true
    if (persisted) {
      navigate(`/summary/${encodeURIComponent(summary.id)}`, { state: { summary }, replace: true })
      return
    }
    navigate('/summary', { state: { summary }, replace: true })
  }

  const finalize = (cancelled: boolean) => {
    if (finalizingRef.current) return
    finalizingRef.current = true
    setFinalizing(true)
    setConfirmEnd(false)
    if (cancelled) engineRef.current?.stop()
    let summary = engineRef.current?.getSummary()
    if (!cancelled) engineRef.current?.stop()
    if (!summary) {
      navigationReleasedRef.current = true
      navigate('/train', { replace: true })
      return
    }
    summary = { ...summary, cancelled }
    summary = applyDailyPhase(summary, cancelled)

    void (async () => {
      let persisted = false
      try {
        const result = await addHistory(summary)
        persisted = result.status === 'persisted'
      } catch {
        persisted = false
      }
      goToSummary(summary, persisted)
    })()
  }
  finalizeRef.current = finalize

  const endSession = useCallback(() => {
    setConfirmEnd(false)
    finalizeRef.current(true)
  }, [])

  const toggleMinimal = useCallback(() => {
    // The toggle lives in a different container per mode, so React unmounts the focused
    // button. Restore focus to its replacement instead of letting it fall to <body>.
    restoreMinimalFocusRef.current = true
    setMinimal((v) => {
      const next = !v
      updatePreferences({ preferMinimalMode: next })
      return next
    })
  }, [updatePreferences])

  useLayoutEffect(() => {
    if (!restoreMinimalFocusRef.current) return
    restoreMinimalFocusRef.current = false
    minimalToggleRef.current?.focus()
  }, [minimal])

  if (finalizing) {
    return (
      <div
        className="session-shell session-finishing"
        role="status"
        aria-busy="true"
        aria-label="Finishing workout…"
      >
        <h1 className="session-phase">Finishing workout…</h1>
        <p className="text-[var(--text-muted)]">Saving your training summary.</p>
      </div>
    )
  }

  if (preparing || !ui) {
    return (
      <div className="session-shell session-preparing" role="status">
        <p className="text-lg text-[var(--text-muted)]">Preparing audio…</p>
      </div>
    )
  }

  const skipDisabled = !ui.canSkipOrRepeat
  const workActive = ui.phase === 'work' && !ui.paused
  const timerState = resolveTimerState(ui.phase, ui.paused, timerMs)
  const phaseTitle =
    ui.phase === 'rest'
      ? 'Rest'
      : ui.phase === 'countdown'
        ? 'Get ready'
        : ui.paused || ui.phase === 'paused'
          ? ui.interrupted
            ? 'Interrupted'
            : 'Paused'
          : `Round ${ui.round}`
  const totalRounds = resolveTotalRounds(config)
  const showRoundBadge = totalRounds > 1 && ui.round > 0
  const trackPhase = ui.phase === 'paused' ? lastRunningPhase : ui.phase
  const phaseTotalMs = trackPhase ? resolvePhaseTotalMs(trackPhase, config) : null

  return (
    <div className={`session-shell ${minimal ? 'session-minimal' : ''}`}>
      <header className="session-top">
        <div>
          <div className="session-meta-row">
            {showRoundBadge ? (
              <span className="session-round-badge mono tabular-nums">
                <span aria-hidden>
                  R{Math.min(ui.round, totalRounds)}/{totalRounds}
                </span>
                <span className="sr-only">
                  Round {Math.min(ui.round, totalRounds)} of {totalRounds}
                </span>
              </span>
            ) : null}
            <p className="session-meta">
              {config.mode} · {config.stance} · {config.pace}
            </p>
          </div>
          <h1 className="session-phase">{phaseTitle}</h1>
          {ui.interrupted && (
            <p className="session-interrupt" role="status">
              Training paused after an interruption. Stale audio was cleared. Tap Resume when ready.
            </p>
          )}
          {audioUnavailable && (config.sound.bellsEnabled || config.sound.tonesEnabled) ? (
            <p className="mt-2 max-w-md text-sm text-[var(--text-muted)]" role="status">
              Audio unavailable — workout will continue with visual cues.
            </p>
          ) : null}
        </div>
        <SessionTimer
          timeRemainingMs={timerMs}
          state={timerState}
          announce={timerAnnounce}
          totalMs={phaseTotalMs}
        />
      </header>

      <CallPanel
        caption={ui.caption}
        flash={callFlash}
        largeText={preferences.largeText || config.largeText}
        captionsEnabled={config.speech.captionsEnabled !== false}
        nextLabel={ui.nextTechniqueLabel}
        showNext={Boolean(workActive && !minimal)}
        speechSupported={ui.speechSupported}
      />

      {ui.currentCombo && !minimal && (
        <>
          <div className="session-combo-mobile">
            <CompactComboPath
              combo={ui.currentCombo}
              activeIndex={ui.currentStepIndex}
              callStyle={config.callStyle}
              stance={config.stance}
              terminology={config.sideTerminology}
            />
          </div>
          <div className="session-combo-desktop">
            <ComboDisplay
              combo={ui.currentCombo}
              activeIndex={ui.currentStepIndex}
              callStyle={config.callStyle}
              stance={config.stance}
              terminology={config.sideTerminology}
              showMeta={false}
            />
          </div>
        </>
      )}

      {!minimal && (
        <div className="session-secondary">
          <button
            ref={minimalToggleRef}
            type="button"
            className="btn"
            onClick={toggleMinimal}
            aria-pressed={minimal}
            aria-label="Minimal mode"
          >
            <Minimize size={18} aria-hidden /> Minimal
          </button>
          {ui.currentCombo && (
            <button
              type="button"
              className={`btn ${favorites.includes(ui.currentCombo.id) ? 'chip-active' : ''}`}
              onClick={() => {
                const id = ui.currentCombo!.id
                const next = !favorites.includes(id)
                toggleFavorite(id)
                if (next) engineRef.current?.markFavorite(id)
                else engineRef.current?.unmarkFavorite(id)
              }}
              aria-pressed={favorites.includes(ui.currentCombo.id)}
            >
              Favorite
            </button>
          )}
          <div className="session-stats" aria-label="Session telemetry">
            <span className="session-stat-pill">
              <span className="session-stat-label">Combos</span>
              <span className="session-stat-val">{ui.combinationsCompleted}</span>
            </span>
            <span className="session-stat-pill">
              <span className="session-stat-label">Techniques</span>
              <span className="session-stat-val">{ui.techniquesCalled}</span>
            </span>
            <span className="session-stat-pill">
              <span className="session-stat-label">Defense</span>
              <span className="session-stat-val">{ui.defenseActions}</span>
            </span>
            <span className="session-stat-pill">
              <span className="session-stat-label">Movement</span>
              <span className="session-stat-val">{ui.movementActions}</span>
            </span>
          </div>
        </div>
      )}

      {minimal && (
        <div className="session-minimal-tools">
          <button
            ref={minimalToggleRef}
            type="button"
            className="btn chip-active"
            onClick={toggleMinimal}
            aria-pressed={minimal}
            aria-label="Minimal mode"
          >
            <Maximize size={18} aria-hidden /> Minimal
          </button>
        </div>
      )}

      {showWakeTip && (
        <p className="session-wake-tip" role="status">
          This browser may not keep the screen awake. Lock orientation and keep the screen on if needed.{' '}
          <button
            type="button"
            className="btn btn-ghost !px-2"
            onClick={() => {
              updatePreferences({ wakeLockNoticeDismissed: true })
              setShowWakeTip(false)
            }}
          >
            Dismiss
          </button>
        </p>
      )}

      <SessionControlDock
        paused={ui.paused || ui.phase === 'paused'}
        skipDisabled={skipDisabled}
        repeatDisabled={skipDisabled || !ui.currentCombo}
        pauseDisabled={ui.phase === 'summary' || ui.phase === 'idle'}
        minimal={minimal}
        onPause={() => engineRef.current?.pause()}
        onResume={() => void engineRef.current?.resume()}
        onSkip={() => void engineRef.current?.skipCombo()}
        onRepeat={() => void engineRef.current?.repeatCombo()}
        onEnd={() => setConfirmEnd(true)}
        endButtonRef={endButtonRef}
      />

      {confirmEnd && blocker.state !== 'blocked' && (
        <ConfirmDialog
          title="End this session?"
          confirmLabel="End session"
          cancelLabel="Keep training"
          danger
          onConfirm={endSession}
          onCancel={() => {
            setConfirmEnd(false)
            endButtonRef.current?.focus()
          }}
        >
          Progress for this round will stop and you will see a summary.
        </ConfirmDialog>
      )}

      {blocker.state === 'blocked' && !finalizing && (
        <ConfirmDialog
          title="Leave this workout?"
          confirmLabel="Leave session"
          cancelLabel="Stay"
          danger
          onConfirm={() => {
            blocker.reset?.()
            finalize(true)
          }}
          onCancel={() => blocker.reset?.()}
        >
          You have an active session with progress. Leaving will end it early.
        </ConfirmDialog>
      )}
    </div>
  )
}
