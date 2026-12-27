import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('desktop starts with an isolated renderer and blocks unsafe capabilities', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'loop-test-'))
  const app = await electron.launch({
    args: ['.', `--user-data-dir=${profile}`],
  })
  try {
    const page = await app.firstWindow()
    await expect(
      page.getByRole('heading', { name: 'Welcome to Loop Jobs' }),
    ).toBeVisible()
    expect(
      await page.evaluate(() => ({
        require: typeof Reflect.get(window, 'require'),
        process: typeof Reflect.get(window, 'process'),
        bridgeKeys: Object.keys(window.loop),
      })),
    ).toEqual({
      require: 'undefined',
      process: 'undefined',
      bridgeKeys: [
        'jobs',
        'platform',
        'onWorkspaceChanged',
        'onGmailStatus',
        'gmail',
        'workspace',
      ],
    })

    const renderer = await app.evaluate(({ app }) =>
      app.getAppMetrics().find((process) => process.type === 'Tab'),
    )
    // Electron reports the process sandbox metric on macOS and Windows only.
    if (process.platform !== 'linux') expect(renderer?.sandboxed).toBe(true)

    expect(
      await page.evaluate(async () => {
        try {
          await fetch('https://example.com')
          return 'allowed'
        } catch {
          return 'blocked'
        }
      }),
    ).toBe('blocked')
    expect(
      await page.evaluate(() => {
        Reflect.set(window, 'inlineScriptRan', false)
        const script = document.createElement('script')
        script.textContent = 'window.inlineScriptRan = true'
        document.body.append(script)
        return Reflect.get(window, 'inlineScriptRan')
      }),
    ).toBe(false)
    await page.evaluate(() => window.open('https://example.com'))
    expect(app.windows()).toHaveLength(1)

    const navigationBlocked = app.evaluate(
      ({ BrowserWindow }) =>
        new Promise<boolean>((resolve) => {
          BrowserWindow.getAllWindows()[0]?.webContents.once(
            'will-frame-navigate',
            (event) => resolve(event.defaultPrevented),
          )
        }),
    )
    await page.evaluate(() => {
      window.location.href = 'https://example.com'
    })
    expect(await navigationBlocked).toBe(true)
    expect(page.url()).toBe('loop://app/index.html')
  } finally {
    await app.close()
    await rm(profile, { recursive: true, force: true })
  }
})
