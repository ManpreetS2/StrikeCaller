import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AppProvider } from '../context/AppContext'
import { appRoutes } from '../routes'

describe('Ringside Broadcast isolated preview prototype', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('renders cleanly from /more and switches all 5 concept screens with keyboard & click', async () => {
    const user = userEvent.setup()
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/more'] })
    render(
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>,
    )

    const previewLink = screen.getByRole('link', { name: /ringside broadcast preview/i })
    expect(previewLink).toBeInTheDocument()
    await user.click(previewLink)

    expect(screen.getByRole('heading', { name: /design concept preview/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /fight camp/i })).toBeInTheDocument()

    // Switch through remaining 4 representative screens
    await user.click(screen.getByRole('tab', { name: /2\. train setup/i }))
    expect(screen.getByRole('heading', { name: /ringside camp configuration/i })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /3\. active session/i }))
    expect(screen.getByText(/ROUND 02 \/ 05/i)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /4\. progress stats/i }))
    expect(screen.getByRole('heading', { name: /training volume & cadence/i })).toBeInTheDocument()

    const builderTab = screen.getByRole('tab', { name: /5\. combo builder/i })
    await user.click(builderTab)
    expect(screen.getByRole('heading', { name: /tactical combo strip/i })).toBeInTheDocument()

    // Builder category tab keyboard support
    const punchesTab = screen.getByRole('tab', { name: 'Punches' })
    punchesTab.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Kicks & Knees' })).toHaveAttribute('aria-selected', 'true')
  }, 15000)
})
