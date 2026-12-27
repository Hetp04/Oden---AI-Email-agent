import { BrowserWindow, dialog, powerMonitor, shell } from 'electron'
import { readFile, stat, writeFile } from 'node:fs/promises'
import { ApplicationRepository } from '../db/applications'
import {
  applicationSchema,
  jobsSnapshotSchema,
  aiConfigSchema,
  askSchema,
} from '../../shared/applications'
import { askAssistant } from './job-assistant'
import { join } from 'node:path'
import { z } from 'zod'
import { openDatabase } from '../db/database'
import { WorkspaceRepository } from '../db/workspace'
import { MailRepository } from '../db/mail'
import { registerWorkspace, createHandlers } from '../ipc/register'
import { GmailService } from '../integrations/gmail/service'
import { ProviderError } from '../integrations/provider'
import type { FieldEncryption } from '../security/encryption'
import {
  changeSchema,
  idSchema,
  type WorkspaceChange,
} from '../../shared/workspace'
import { gmailStatusSchema } from '../../shared/gmail'

export function createServices(
  storage: string,
  encryption: FieldEncryption,
  developmentUrl?: string,
): () => void {
  const demoDb = openDatabase(join(storage, 'demo.sqlite')),
    liveDb = openDatabase(join(storage, 'live.sqlite'))
  const demo = new WorkspaceRepository(demoDb, encryption, 'demo'),
    live = new WorkspaceRepository(liveDb, encryption, 'live'),
    mail = new MailRepository(liveDb, encryption)
  let mode: 'demo' | 'live' = mail.setting('mode') === 'live' ? 'live' : 'demo'
  const repository = () => (mode === 'demo' ? demo : live)
  const demoJobs = new ApplicationRepository(demoDb, encryption, 'demo')
  const liveJobs = new ApplicationRepository(liveDb, encryption, 'live')
  const jobs = () => (mode === 'demo' ? demoJobs : liveJobs)
  const broadcast = (channel: string, value: unknown) => {
    for (const window of BrowserWindow.getAllWindows())
      window.webContents.send(channel, value)
  }
  const gmail = new GmailService(
    mail,
    (change) => {
      if (mode === 'live')
        broadcast('workspace:changed', changeSchema.parse(change))
    },
    () => broadcast('gmail:status', gmailStatusSchema.parse(gmail.status())),
  )
  function activateLive(): WorkspaceChange {
    mode = 'live'
    mail.setSetting('mode', mode)
    mail.setSetting('started', 'true')
    gmail.resume()
    const change = { ...live.snapshot(), replace: true }
    broadcast('workspace:changed', change)
    return change
  }
  registerWorkspace(
    repository,
    () => {
      mode = 'demo'
      mail.setSetting('mode', mode)
      gmail.pause()
      return demo.startDemo()
    },
    (id) => (mode === 'demo' ? demo.track(id) : gmail.track(id)),
    developmentUrl,
  )
  const handle = createHandlers(developmentUrl)
  handle('jobs:get', z.undefined(), jobsSnapshotSchema, () => jobs().snapshot())
  handle('jobs:initialize', z.undefined(), jobsSnapshotSchema, () =>
    jobs().initialize(),
  )
  handle('jobs:save', applicationSchema, jobsSnapshotSchema, (app) =>
    jobs().save(app),
  )
  handle('jobs:undo', z.undefined(), jobsSnapshotSchema, () => jobs().undo())
  handle(
    'jobs:draft',
    z.object({ id: idSchema, body: z.string().max(50000) }),
    jobsSnapshotSchema,
    ({ id, body }) => jobs().draft(id, body),
  )
  handle(
    'jobs:ask',
    askSchema,
    jobsSnapshotSchema,
    ({ prompt, applicationId }) => askAssistant(jobs(), prompt, applicationId),
  )
  handle('jobs:ai', aiConfigSchema, jobsSnapshotSchema, (config) => {
    const repo = jobs()
    if (config.key) repo.mail.setSecret('ai-key', config.key)
    repo.mail.setSetting('ai-enabled', String(config.enabled))
    repo.mail.setSetting('ai-model', config.model)
    return repo.snapshot()
  })
  handle('jobs:clearChat', z.undefined(), jobsSnapshotSchema, () =>
    jobs().clearChat(),
  )
  handle('jobs:clear', z.undefined(), jobsSnapshotSchema, () => jobs().clear())
  handle(
    'jobs:url',
    z.url().refine((url) => /^https?:\/\//.test(url)),
    z.boolean(),
    async (url) => {
      await shell.openExternal(url)
      return true
    },
  )
  handle('jobs:export', z.undefined(), z.boolean(), async () => {
    const snapshot = jobs().snapshot()
    const result = await dialog.showSaveDialog({
      title: 'Export applications',
      defaultPath: 'loop-jobs-export.json',
      filters: [{ name: 'JSON', extensions: ['json'] }],
    })
    if (result.canceled || !result.filePath) return false
    await writeFile(
      result.filePath,
      JSON.stringify(
        {
          applications: snapshot.applications,
          history: snapshot.history,
          drafts: snapshot.drafts,
        },
        null,
        2,
      ),
      { mode: 0o600 },
    )
    return true
  })
  handle('workspace:live', z.undefined(), changeSchema, activateLive)
  handle('gmail:status', z.undefined(), gmailStatusSchema, () => gmail.status())
  async function configure(): Promise<void> {
    const result = await dialog.showOpenDialog({
      title: 'Choose Google Desktop OAuth client',
      properties: ['openFile'],
      filters: [{ name: 'Google OAuth configuration', extensions: ['json'] }],
    })
    const path = result.filePaths[0]
    if (result.canceled || !path) throw new ProviderError('cancelled')
    if ((await stat(path)).size > 64_000)
      throw new ProviderError('configuration')
    let data: unknown
    try {
      data = JSON.parse(await readFile(path, 'utf8'))
    } catch {
      throw new ProviderError('configuration')
    }
    gmail.configure(data)
  }
  handle('gmail:configure', z.undefined(), gmailStatusSchema, async () => {
    await configure()
    return gmail.status()
  })
  handle('gmail:connect', z.undefined(), gmailStatusSchema, async () => {
    if (!gmail.status().configured) await configure()
    activateLive()
    await gmail.connect((url) => shell.openExternal(url))
    return gmail.status()
  })
  handle('gmail:cancel', z.undefined(), gmailStatusSchema, () => {
    gmail.cancel()
    return gmail.status()
  })
  handle('gmail:disconnect', z.undefined(), gmailStatusSchema, async () => {
    await gmail.disconnect()
    return gmail.status()
  })
  handle(
    'gmail:list',
    z.strictObject({ query: z.string().max(500), more: z.boolean() }),
    changeSchema,
    ({ query, more }) => {
      if (mode !== 'live') throw new ProviderError('configuration')
      return gmail.list(query, more)
    },
  )
  handle('gmail:check', z.undefined(), changeSchema, () => {
    if (mode !== 'live') throw new ProviderError('configuration')
    return gmail.check()
  })
  handle('gmail:open', idSchema, z.boolean(), async (id) => {
    if (mode !== 'live') throw new ProviderError('configuration')
    const thread = mail.thread(id),
      email = gmail.status().email
    if (!thread || !email) throw new ProviderError('configuration')
    const query = `subject:${JSON.stringify(thread.subject)}`
    await shell.openExternal(
      `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}#search/${encodeURIComponent(query)}`,
    )
    return true
  })
  const wake = () => {
    if (mode === 'live') gmail.resume()
  }
  powerMonitor.on('resume', wake)
  if (mode === 'live') gmail.resume()
  return () => {
    gmail.dispose()
    powerMonitor.removeListener('resume', wake)
    demoDb.close()
    liveDb.close()
  }
}
