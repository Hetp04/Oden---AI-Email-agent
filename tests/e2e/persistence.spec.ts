import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('workspace survives native app restart', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-persist-'))
  let app = await electron.launch({ args: ['.', `--user-data-dir=${profile}`] })
  try {
    let page = await app.firstWindow()
    await page.getByRole('button', { name: 'Try the demo' }).click()
    await page.getByRole('button', { name: 'New card', exact: true }).click()
    await page
      .getByLabel('Deliverable', { exact: true })
      .fill('Remember after restart')
    await page.getByRole('button', { name: 'Save card', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await app.close()
    app = await electron.launch({ args: ['.', `--user-data-dir=${profile}`] })
    page = await app.firstWindow()
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Remember after restart', exact: true }),
    ).toBeVisible()
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
