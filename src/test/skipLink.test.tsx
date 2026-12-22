import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppProvider } from '../context/AppContext'
import { appRoutes } from '../routes'

describe('skip link', () => {
  it('moves focus to the main content without following its hash href', async () => {
    const user = userEvent.setup()
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/stats'] })
    render(
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>,
    )
    const link = screen.getByRole('link', { name: 'Skip to content' })
    let followed = false
    const record = (event: MouseEvent) => {
      followed = !event.defaultPrevented
    }
    window.addEventListener('click', record)
    link.focus()
    await user.keyboard('{Enter}')
    window.removeEventListener('click', record)

    expect(followed).toBe(false)
    expect(screen.getByRole('main')).toHaveFocus()
    expect(router.state.location.pathname).toBe('/stats')
  })
})
