import { memo, type KeyboardEvent, type RefObject } from 'react'
import { Pause, Play, SkipForward, Repeat, Square } from 'lucide-react'

export interface SessionDockProps {
  paused: boolean
  skipDisabled: boolean
  repeatDisabled: boolean
  pauseDisabled: boolean
  minimal: boolean
  onPause: () => void
  onResume: () => void
  onSkip: () => void
  onRepeat: () => void
  onEnd: () => void
  endButtonRef?: RefObject<HTMLButtonElement | null>
}

/**
 * Toolbar keyboard pattern: ArrowLeft/ArrowRight (wrapping) and Home/End move focus
 * across the enabled buttons. Tab order is unchanged so existing navigation still works.
 */
function handleToolbarKeyDown(event: KeyboardEvent<HTMLDivElement>) {
  const { key } = event
  if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
  if (buttons.length === 0) return
  const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
  let nextIndex: number
  if (key === 'Home') nextIndex = 0
  else if (key === 'End') nextIndex = buttons.length - 1
  else if (current === -1) nextIndex = key === 'ArrowRight' ? 0 : buttons.length - 1
  else nextIndex = (current + (key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
  event.preventDefault()
  buttons[nextIndex]?.focus()
}

/** Thumb-zone session controls for phone; larger targets, safe-area aware. */
export const SessionControlDock = memo(function SessionControlDock({
  paused,
  skipDisabled,
  repeatDisabled,
  pauseDisabled,
  minimal,
  onPause,
  onResume,
  onSkip,
  onRepeat,
  onEnd,
  endButtonRef,
}: SessionDockProps) {
  return (
    <div
      className="session-dock"
      role="toolbar"
      aria-label="Session controls"
      aria-orientation="horizontal"
      onKeyDown={handleToolbarKeyDown}
    >
      <div className="session-dock-inner">
        {paused ? (
          <button
            type="button"
            className="btn btn-primary session-dock-primary"
            onClick={onResume}
            aria-label="Resume session"
          >
            <Play size={22} aria-hidden /> Resume
          </button>
        ) : (
          <button
            type="button"
            className="btn session-dock-primary session-dock-pause"
            onClick={onPause}
            aria-label="Pause session"
            disabled={pauseDisabled}
          >
            <Pause size={22} aria-hidden /> Pause
          </button>
        )}

        {!minimal && (
          <>
            <button
              type="button"
              className="btn session-dock-btn"
              onClick={onRepeat}
              aria-label="Repeat combination"
              disabled={repeatDisabled}
            >
              <Repeat size={20} aria-hidden />
              <span>Repeat</span>
            </button>
            <button
              type="button"
              className="btn session-dock-btn"
              onClick={onSkip}
              aria-label="Skip combination"
              disabled={skipDisabled}
            >
              <SkipForward size={20} aria-hidden />
              <span>Skip</span>
            </button>
          </>
        )}

        <button
          ref={endButtonRef}
          type="button"
          className="btn btn-danger session-dock-end"
          onClick={onEnd}
          aria-label="End session"
        >
          <Square size={18} aria-hidden /> End
        </button>
      </div>
    </div>
  )
})
