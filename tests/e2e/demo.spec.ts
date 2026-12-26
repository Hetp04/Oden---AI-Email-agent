import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('demo cards, review, drafts and responsive navigation work', async () => {
  const testInfo = test.info()
  const profile = await mkdtemp(join(tmpdir(), 'loop-demo-'))
  const app = await electron.launch({
    args: ['.', `--user-data-dir=${profile}`],
  })
  try {
    const page = await app.firstWindow()
    await page.getByRole('button', { name: 'Try the demo' }).click()
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await page.getByRole('button', { name: 'New card', exact: true }).click()
    await page
      .getByLabel('Deliverable', { exact: true })
      .fill('Send the test report')
    await page.getByLabel('Person', { exact: true }).fill('Avery')
    await page.getByRole('button', { name: 'Save card', exact: true }).click()
    await page
      .getByRole('button', { name: 'Send the test report', exact: true })
      .click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page
      .getByLabel('Deliverable', { exact: true })
      .fill('Send the final test report')
    await page.getByRole('button', { name: 'Save card', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: 'Send the final test report' }),
    ).toBeVisible()
    await page
      .getByLabel('Move to', { exact: true })
      .selectOption('Waiting on them')
    await page.getByRole('button', { name: 'Confirm move' }).click()
    await expect(
      page
        .getByRole('region', { name: 'Waiting on them', exact: true })
        .getByRole('button', {
          name: 'Send the final test report',
          exact: true,
        }),
    ).toBeVisible()
    await page
      .getByRole('button', { name: 'Send the final test report', exact: true })
      .click()
    await page.getByRole('button', { name: 'Snooze until tomorrow' }).click()
    await page.getByRole('button', { name: 'Close dialog' }).click()
    await page.getByLabel('Filter status').selectOption('snoozed')
    await page
      .getByRole('button', { name: 'Send the final test report', exact: true })
      .click()
    await page.getByRole('button', { name: 'Unsnooze', exact: true }).click()
    await page.getByRole('button', { name: 'Complete', exact: true }).click()
    await page.getByRole('button', { name: 'Reopen', exact: true }).click()
    await page.getByRole('button', { name: 'Archive', exact: true }).click()
    await page.getByLabel('Filter status').selectOption('archived')
    await expect(
      page.getByRole('button', {
        name: 'Send the final test report',
        exact: true,
      }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(page.getByText('No cards found')).toBeVisible()
    await page.getByLabel('Filter status').selectOption('active')

    await page.getByRole('button', { name: 'Suggestions', exact: true }).click()
    await page
      .getByLabel('Suggested deliverable')
      .fill('Add accessibility scope')
    await page
      .getByRole('button', { name: 'Approve card', exact: true })
      .click()
    await expect(page.getByText('No suggestions to review')).toBeVisible()
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await page
      .getByRole('button', { name: 'Receive the job description', exact: true })
      .click()
    await page.getByRole('button', { name: 'Draft reply', exact: true }).click()
    await page
      .getByLabel('Reply body')
      .fill('Hi Sarah, just following up on the job description. Thanks!')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await expect(
      page.getByText(
        'Hi Sarah, just following up on the job description. Thanks!',
      ),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Send unavailable' }),
    ).toBeDisabled()
    await page.getByRole('button', { name: 'Close draft' }).click()
    await page.getByRole('button', { name: 'Draft reply', exact: true }).click()
    await expect(page.getByLabel('Reply body')).toHaveValue(
      'Hi Sarah, just following up on the job description. Thanks!',
    )
    await page.keyboard.press('Escape')
    await expect(
      page.getByRole('dialog', { name: 'Card details' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [800, 600],
    ] as const) {
      await app.evaluate(
        ({ BrowserWindow }, size) =>
          BrowserWindow.getAllWindows()[0]?.setSize(size.width, size.height),
        { width, height },
      )
      await expect(
        page.getByRole('button', { name: 'Settings', exact: true }),
      ).toBeVisible()
      await page.screenshot({ path: testInfo.outputPath(`board-${width}.png`) })
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    }
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByLabel('Demo connection state').selectOption('offline')
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await expect(
      page.getByText('Offline preview.', { exact: false }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByLabel('Demo connection state').selectOption('error')
    await page.getByRole('button', { name: 'Inbox', exact: true }).click()
    await page.getByRole('button', { name: 'Retry', exact: true }).click()
    await page
      .getByRole('button', { name: 'Stop tracking', exact: true })
      .click()
    await expect(
      page.getByRole('button', { name: 'Track conversation', exact: true }),
    ).toBeVisible()
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
