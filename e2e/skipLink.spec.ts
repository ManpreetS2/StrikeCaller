import { expect, openApp, test } from './helpers/app'

/**
 * Regression: under HashRouter, following `href="#main"` navigated to `#/main` (a missing
 * route). The skip link must keep the current route and move focus to the main landmark.
 */
const ROUTES = ['/train', '/builder', '/settings', '/stats'] as const

test.describe('skip link', () => {
  for (const route of ROUTES) {
    test(`on ${route} keeps the route and moves focus to #main`, async ({ page }) => {
      await openApp(page, route)
      const routePattern = new RegExp(`#${route}$`)
      await expect(page).toHaveURL(routePattern)
      const main = page.locator('main#main')
      await expect(main).toBeVisible()

      const skip = page.getByRole('link', { name: 'Skip to content' })
      await skip.focus()
      await expect(skip).toBeFocused()
      await page.keyboard.press('Enter')

      await expect(main).toBeFocused()
      await expect(page).toHaveURL(routePattern)
      await expect(page).not.toHaveURL(/#\/?main/)
    })
  }
})
