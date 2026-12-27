import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Search, list and navigate the jobs workspace at desktop sizes', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-jobs-'))
  const launch = () =>
    electron.launch({ args: ['.', `--user-data-dir=${profile}`] })
  const app = await launch()
  try {
    const page = await app.firstWindow()
    await page.getByText('Try the demo').click()

    await expect(page.locator('.job-column')).toHaveCount(5)
    await page.getByLabel('Search applications').fill('Meridian')
    await expect(page.locator('.job-card')).toHaveCount(1)
    await page.getByRole('button', { name: 'List', exact: true }).click()
    await expect(page.locator('tbody tr')).toHaveCount(1)
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [800, 600],
    ]) {
      await app.evaluate(
        ({ BrowserWindow }, [w, h]) =>
          BrowserWindow.getAllWindows()[0]!.setContentSize(w!, h!),
        [width, height],
      )
      for (const name of [
        'Overview',
        'Applications',
        'Companies',
        'Contacts',
        'Calendar',
        'Ask Loop',
        'Inbox',
      ]) {
        await page
          .getByRole('navigation')
          .getByRole('button', { name, exact: true })
          .click()
        await expect(
          page.getByRole('heading', { name, exact: true, level: 1 }),
        ).toBeVisible()
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name,
        ).toBe(true)
      }
    }
    await page.getByLabel('Search email').fill('Jamie')
    await page.locator('.thread-row').first().click()
    await expect(page.locator('.thread-preview .message').first()).toBeVisible()
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
