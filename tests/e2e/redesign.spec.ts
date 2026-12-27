import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('redesigned workspace search, list filters, daily actions and screen layouts', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-design-'))
  const app = await electron.launch({
    args: ['.', `--user-data-dir=${profile}`],
  })
  try {
    const page = await app.firstWindow()
    const screenshot = (name: string) =>
      page.screenshot({
        path: test.info().outputPath(`${name}.png`),
        animations: 'disabled',
      })
    await expect(
      page.getByRole('heading', { name: 'Welcome to Loop' }),
    ).toBeVisible()
    await screenshot('onboarding')
    await page.getByRole('button', { name: 'Try the demo' }).click()
    await expect(page.getByText('2 items need your attention')).toBeVisible()
    await page
      .getByRole('button', {
        name: 'Complete Review the onboarding flow',
        exact: true,
      })
      .click()
    await expect(page.getByText('1 item needs your attention')).toBeVisible()
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(page.getByText('2 items need your attention')).toBeVisible()
    await page
      .getByRole('button', {
        name: 'Snooze Confirm the payment date until tomorrow',
        exact: true,
      })
      .click()
    await expect(page.getByText('1 item needs your attention')).toBeVisible()
    await page.getByRole('button', { name: 'Undo', exact: true }).click()

    await page
      .getByRole('button', { name: 'Search workspace', exact: true })
      .click()
    await expect(
      page.getByRole('textbox', { name: 'Search workspace cards' }),
    ).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(
      page.getByRole('button', { name: 'Search workspace', exact: true }),
    ).toBeFocused()
    await page.keyboard.press('Meta+k')
    await page
      .getByRole('textbox', { name: 'Search workspace cards' })
      .fill('Sarah')
    await page
      .getByRole('dialog', { name: 'Search workspace', exact: true })
      .getByRole('button', { name: /Receive the job description/ })
      .click()
    await expect(
      page.getByRole('heading', {
        name: 'Receive the job description',
        exact: true,
      }),
    ).toBeVisible()
    await screenshot('detail')
    await page.getByRole('button', { name: 'Draft reply', exact: true }).click()
    await page
      .getByLabel('Reply body')
      .fill(
        'Hi Sarah, could you share the job description when you have a moment?',
      )
    await screenshot('composer')
    await page.getByRole('button', { name: 'Close draft', exact: true }).click()
    await page
      .getByRole('button', { name: 'Close dialog', exact: true })
      .click()
    await page
      .getByRole('button', { name: /Receive the job description Hi Sarah/ })
      .click()
    await expect(
      page.getByRole('dialog', { name: 'Draft reply' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(
      page.getByRole('dialog', { name: 'Card details' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await page.getByRole('button', { name: 'Show list', exact: true }).click()
    await expect(page.getByRole('table')).toBeVisible()
    await page.getByLabel('Search cards').fill('Sarah')
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(3)
    await page.getByLabel('Filter owner').selectOption('me')
    await expect(page.getByText('No cards found')).toBeVisible()
    await page
      .getByRole('button', { name: 'Clear filters', exact: true })
      .click()
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(6)
    await screenshot('list')
    await page.getByRole('button', { name: 'Show board', exact: true }).click()
    await page
      .getByRole('button', { name: 'Collapse sidebar', exact: true })
      .click()
    await expect(
      page.getByRole('button', { name: 'Settings', exact: true }),
    ).toBeVisible()
    await page
      .getByRole('button', { name: 'Show sidebar', exact: true })
      .click()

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
      for (const screen of [
        'Today',
        'Board',
        'Inbox',
        'Suggestions',
        'Automations',
        'Connections',
        'Settings',
      ]) {
        await page
          .getByRole('navigation', { name: 'Main navigation' })
          .getByRole('button', { name: screen, exact: true })
          .click()
        await expect(
          page.getByRole('heading', { name: screen, exact: true }),
        ).toBeVisible()
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true)
        await screenshot(`${screen.toLowerCase()}-${width}`)
      }
    }
    await app.evaluate(({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows()[0]
      window?.setSize(1440, 900)
      window?.webContents.setZoomFactor(2)
    })
    for (const screen of ['Board', 'Inbox', 'Settings']) {
      await page
        .getByRole('navigation')
        .getByRole('button', { name: screen, exact: true })
        .click()
      await expect(
        page.getByRole('heading', { name: screen, exact: true }),
      ).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      const capture = await app.evaluate(async ({ BrowserWindow }) => {
        const window = BrowserWindow.getAllWindows()[0]
        if (!window) throw new Error('Test window closed')
        return (await window.webContents.capturePage())
          .toPNG()
          .toString('base64')
      })
      await writeFile(
        test.info().outputPath(`${screen.toLowerCase()}-zoom-200.png`),
        Buffer.from(capture, 'base64'),
      )
    }
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0]?.webContents.setZoomFactor(1),
    )
    await page.getByLabel('Demo connection state').selectOption('loading')
    await page.getByRole('button', { name: 'Board', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: 'Loading conversations…' }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Finish loading' }).click()
    await expect(
      page.getByRole('region', { name: 'Needs my action', exact: true }),
    ).toBeVisible()
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0]?.setSize(800, 600),
    )
    await page.getByRole('button', { name: 'New card', exact: true }).click()
    const longTitle =
      'Review the complete accessibility specification, onboarding copy, keyboard interactions, and revised handoff requirements before the next project planning session'
    await page.getByLabel('Deliverable', { exact: true }).fill(longTitle)
    await page
      .getByLabel('Person', { exact: true })
      .fill('Alexandra Rivera — Accessibility and Product Design')
    await page.getByRole('button', { name: 'Save card', exact: true }).click()
    await expect(
      page.getByRole('button', { name: longTitle, exact: true }),
    ).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await screenshot('board-long-text-800')
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
