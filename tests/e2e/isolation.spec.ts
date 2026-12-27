import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Demo applications and messages stay outside the local workspace', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-jobs-'))
  const launch = () =>
    electron.launch({ args: ['.', `--user-data-dir=${profile}`] })
  const app = await launch()
  try {
    const page = await app.firstWindow()
    await page.getByText('Try the demo').click()

    await expect(page.getByLabel('Move Meridian')).toBeVisible()
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByText('Switch to my workspace').click()
    await expect(page.getByLabel('Search applications')).toBeVisible()
    await expect(page.getByLabel('Move Meridian')).toHaveCount(0)
    await expect(page.locator('.job-card')).toHaveCount(0)
    await page.getByRole('button', { name: 'Inbox' }).click()
    await expect(
      page.getByText('Bring your conversations together'),
    ).toBeVisible()
    await expect(page.getByText('Sample conversations')).toHaveCount(0)
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
