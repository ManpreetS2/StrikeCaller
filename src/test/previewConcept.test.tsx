import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProvider } from '../context/AppContext'
import { appRoutes } from '../routes'

describe('Multi-concept UI/UX exploration studio', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('navigates from /more, switches all 3 distinct design concepts with keyboard & click, and toggles phase/stress', async () => {
    const user = userEvent.setup()
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/more'] })
    render(
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>,
    )

    await user.click(screen.getByRole('link', { name: /design concept exploration/i }))
    expect(screen.getByRole('heading', { name: /design concept exploration/i })).toBeInTheDocument()

    // Concept 1 active by default
    expect(screen.getByText(/UNIT SC-01/i)).toBeInTheDocument()

    // Keyboard navigation from Concept 1 -> Concept 2 (Corner Nights)
    const c1 = screen.getByRole('tab', { name: /concept 1 · tactical chrono/i })
    c1.focus()
    await user.keyboard('{ArrowRight}')
    const c2 = screen.getByRole('tab', { name: /concept 2 · corner nights/i })
    expect(c2).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText(/MAIN CARD ·/i)).toBeInTheDocument()

    // Keyboard navigation -> Concept 3 (Kinetic Flow)
    await user.keyboard('{ArrowRight}')
    const c3 = screen.getByRole('tab', { name: /concept 3 · kinetic flow/i })
    expect(c3).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText(/KINETIC FLOW · ONE-HAND MODE/i)).toBeInTheDocument()

    // Toggle 7-strike stress test and rest phase
    await user.click(screen.getByRole('button', { name: /3-strike standard/i }))
    expect(screen.getByText(/Switch Body Kick/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /phase: work/i }))
    expect(screen.getByText(/00:28/)).toBeInTheDocument()

    // Switch screen views inside concept
    await user.click(screen.getByRole('tab', { name: /home & quick start/i }))
    expect(screen.getByRole('heading', { name: /zero-look round start/i })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /telemetry & stats/i }))
    expect(screen.getByText(/6 DAYS/)).toBeInTheDocument()
  }, 15000)
})
