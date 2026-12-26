import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('live and demo workspaces remain separate without a connected account', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-isolation-'))
  const app = await electron.launch({
    args: ['.', `--user-data-dir=${profile}`],
  })
  try {
    const page = await app.firstWindow()
    await page.getByRole('button', { name: 'Use local workspace' }).click()
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await expect(page.getByText('No cards found')).toBeVisible()
    await page.getByRole('button', { name: 'New card', exact: true }).click()
    await page
      .getByLabel('Deliverable', { exact: true })
      .fill('Only in live workspace')
    await page.getByRole('button', { name: 'Save card', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByRole('button', { name: 'Open demo workspace' }).click()
    await page.getByRole('button', { name: 'Reset demo', exact: true }).click()
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Only in live workspace', exact: true }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('button', {
        name: 'Receive the job description',
        exact: true,
      }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByRole('button', { name: 'Open live workspace' }).click()
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Only in live workspace', exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', {
        name: 'Receive the job description',
        exact: true,
      }),
    ).toHaveCount(0)
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('button', { name: 'Connections', exact: true })
      .click()
    await expect(
      page.getByRole('button', { name: 'Choose OAuth client' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Connect Gmail', exact: true }),
    ).toBeVisible()
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
