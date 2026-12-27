import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Move, undo, edit, archive and restore an application', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-jobs-'))
  const launch = () =>
    electron.launch({ args: ['.', `--user-data-dir=${profile}`] })
  const app = await launch()
  try {
    const page = await app.firstWindow()
    await page.getByText('Try the demo').click()

    const move = page.getByLabel('Move Meridian')
    await move.selectOption('Applied')
    await expect(move).toHaveValue('Applied')
    await page.getByText('Undo', { exact: true }).click()
    await expect(move).toHaveValue('Saved')
    await page.getByLabel('Open Design Engineer at Meridian').click()
    await page.getByText('Edit', { exact: true }).click()
    await page.getByLabel('Role', { exact: true }).fill('Designer')
    await page.getByText('Save application', { exact: true }).click()
    await page.getByText('Archive application', { exact: true }).click()
    await expect(move).toHaveCount(0)
    await page.getByLabel('Filter applications').selectOption('archived')
    await page.getByLabel('Open Designer at Meridian').click()
    await page.getByText('Restore application', { exact: true }).click()
    await expect(move).toHaveCount(0)
    await page.getByLabel('Filter applications').selectOption('all')
    await expect(move).toBeVisible()
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
