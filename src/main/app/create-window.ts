import { BrowserWindow } from 'electron'
import { join } from 'node:path'

export async function createWindow(
  developmentUrl?: string,
): Promise<BrowserWindow> {
  const window = new BrowserWindow({
    width: 1080,
    height: 740,
    minWidth: 720,
    minHeight: 520,
    show: false,
    title: 'Loop',
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
    },
  })

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.webContents.on('will-frame-navigate', (event) =>
    event.preventDefault(),
  )
  window.webContents.on('will-attach-webview', (event) =>
    event.preventDefault(),
  )
  window.once('ready-to-show', () => window.show())
  await window.loadURL(developmentUrl ?? 'loop://app/index.html')
  return window
}
