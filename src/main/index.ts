import { openDatabase } from './db/database'
import { openEncryption } from './security/secrets'
import { WorkspaceRepository } from './db/workspace'
import { registerWorkspace } from './ipc/register'
import { app, BrowserWindow, dialog, net, protocol, session } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createWindow } from './app/create-window'
import { productionCsp, rendererAssetPath } from './app/content-policy'

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'loop',
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
])

async function start(): Promise<void> {
  await app.whenReady()
  app.setName('Loop')
  session.defaultSession.setPermissionRequestHandler(
    (_contents, _permission, callback) => callback(false),
  )
  session.defaultSession.setPermissionCheckHandler(() => false)
  session.defaultSession.on('will-download', (event) => event.preventDefault())

  protocol.handle('loop', async (request) => {
    const path = rendererAssetPath(
      request.url,
      join(import.meta.dirname, '../renderer'),
    )
    if (!path || request.method !== 'GET')
      return new Response(null, { status: 403 })
    try {
      const response = await net.fetch(pathToFileURL(path).toString())
      response.headers.set('Content-Security-Policy', productionCsp)
      response.headers.set('X-Content-Type-Options', 'nosniff')
      return response
    } catch {
      return new Response(null, { status: 404 })
    }
  })

  const developmentUrl = app.isPackaged
    ? undefined
    : process.env.ELECTRON_RENDERER_URL
  if (developmentUrl && new URL(developmentUrl).hostname !== '127.0.0.1') {
    throw new Error('The development renderer must use the loopback host.')
  }
  const storage = join(app.getPath('userData'), 'workspace')
  const encryption = await openEncryption(storage)
  const db = openDatabase(join(storage, 'demo.sqlite'))
  registerWorkspace(new WorkspaceRepository(db, encryption), developmentUrl)
  app.on('will-quit', () => db.close())
  await createWindow(developmentUrl)
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow(developmentUrl).catch(failStartup)
    }
  })
}

function failStartup(): void {
  dialog.showErrorBox(
    'Loop could not start',
    'The application window could not load. Rebuild Loop and try again.',
  )
  app.exit(1)
}

app.on('window-all-closed', () => app.quit())
void start().catch(failStartup)
