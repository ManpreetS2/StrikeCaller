import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProvider } from '../context/AppContext'
import { appRoutes } from '../routes'
import { SessionControlDock, type SessionDockProps } from '../components/SessionControlDock'
import { DEFAULT_PREFERENCES } from '../data/defaults'

describe('skip link', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView

  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(
      'strikecaller:preferences',
      JSON.stringify({ ...DEFAULT_PREFERENCES, onboardingComplete: true }),
    )
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView
    vi.restoreAllMocks()
  })

  it.each(['/train', '/builder', '/settings', '/stats'])(
    'on %s keeps the route and moves focus to #main',
    async (route) => {
      const router = createMemoryRouter(appRoutes, { initialEntries: [route] })
      render(
        <AppProvider>
          <RouterProvider router={router} />
        </AppProvider>,
      )
      const main = document.getElementById('main')!
      expect(main).toHaveAttribute('tabindex', '-1')

      const skip = screen.getByRole('link', { name: 'Skip to content' })
      const notCancelled = fireEvent.click(skip)
      expect(notCancelled).toBe(false)
      expect(router.state.location.pathname).toBe(route)
      expect(document.activeElement).toBe(main)
      expect(main.scrollIntoView).toHaveBeenCalled()
    },
    15000,
  )
})

describe('SessionControlDock toolbar keyboard', () => {
  function renderDock(overrides: Partial<SessionDockProps> = {}) {
    const props: SessionDockProps = {
      paused: false,
      skipDisabled: false,
      repeatDisabled: false,
      pauseDisabled: false,
      minimal: false,
      onPause: vi.fn(),
      onResume: vi.fn(),
      onSkip: vi.fn(),
      onRepeat: vi.fn(),
      onEnd: vi.fn(),
      ...overrides,
    }
    return render(<SessionControlDock {...props} />)
  }

  it('keeps role="toolbar" and moves focus with ArrowLeft/ArrowRight, wrapping', async () => {
    const user = userEvent.setup()
    renderDock()
    expect(screen.getByRole('toolbar', { name: 'Session controls' })).toBeInTheDocument()

    const pause = screen.getByRole('button', { name: 'Pause session' })
    pause.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Repeat combination' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Skip combination' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'End session' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(pause).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('button', { name: 'End session' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(pause).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('button', { name: 'End session' })).toHaveFocus()
  })

  it('skips disabled buttons', async () => {
    const user = userEvent.setup()
    renderDock({ skipDisabled: true, repeatDisabled: true })
    const pause = screen.getByRole('button', { name: 'Pause session' })
    pause.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'End session' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(pause).toHaveFocus()
  })

  it('moves across Resume and End only in minimal mode', async () => {
    const user = userEvent.setup()
    renderDock({ paused: true, minimal: true })
    const resume = screen.getByRole('button', { name: 'Resume session' })
    resume.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'End session' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(resume).toHaveFocus()
  })
})
