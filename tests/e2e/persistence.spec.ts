import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Applications and local drafts survive a restart', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-jobs-'))
  const launch = () =>
    electron.launch({ args: ['.', `--user-data-dir=${profile}`] })
  let app = await launch()
  try {
    let page = await app.firstWindow()
    await page.getByText('Try the demo').click()
    await page.locator('.page-header').getByText('Add application').click()
    await page.getByLabel('Company', { exact: true }).fill('Example Co')
    await page.getByLabel('Role', { exact: true }).fill('Researcher')
    await page.getByRole('button', { name: 'Save application' }).click()
    await page.getByText('Draft reply', { exact: true }).click()
    await page.getByLabel('Reply body').fill('Thank you for the interview.')
    await page.getByText('Preview', { exact: true }).click()
    await expect(page.getByText('Thank you for the interview.')).toBeVisible()
    await page.getByLabel('Close dialog').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await app.close()
    app = await launch()
    page = await app.firstWindow()
    await page.getByLabel('Open Researcher at Example Co').click()
    await page.getByText('Draft reply', { exact: true }).click()
    await expect(page.getByLabel('Reply body')).toHaveValue(
      'Thank you for the interview.',
    )
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
