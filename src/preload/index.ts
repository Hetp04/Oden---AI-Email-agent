import { gmailStatusSchema } from '../shared/gmail'
import { jobsSnapshotSchema } from '../shared/applications'
import { contextBridge, ipcRenderer } from 'electron'
import { z } from 'zod'
import type { DesktopApi } from '../shared/contracts'
import {
  changeSchema,
  publicErrorSchema,
  workspaceSchema,
  type Result,
} from '../shared/workspace'

async function invoke<T>(
  channel: string,
  schema: z.ZodType<T>,
  input?: unknown,
): Promise<Result<T>> {
  return z
    .discriminatedUnion('ok', [
      z.object({ ok: z.literal(true), value: schema }),
      z.object({ ok: z.literal(false), code: publicErrorSchema }),
    ])
    .parse(await ipcRenderer.invoke(channel, input))
}
const api: DesktopApi = {
  jobs: {
    get: () => invoke('jobs:get', jobsSnapshotSchema),
    initialize: () => invoke('jobs:initialize', jobsSnapshotSchema),
    save: (application) => invoke('jobs:save', jobsSnapshotSchema, application),
    undo: () => invoke('jobs:undo', jobsSnapshotSchema),
    draft: (id, body) => invoke('jobs:draft', jobsSnapshotSchema, { id, body }),
    ask: (prompt, applicationId) =>
      invoke('jobs:ask', jobsSnapshotSchema, { prompt, applicationId }),
    configureAi: (config) => invoke('jobs:ai', jobsSnapshotSchema, config),
    clearChat: () => invoke('jobs:clearChat', jobsSnapshotSchema),
    clear: () => invoke('jobs:clear', jobsSnapshotSchema),
    export: () => invoke('jobs:export', z.boolean()),
    openUrl: (url) => invoke('jobs:url', z.boolean(), url),
  },
  platform: 'desktop',
  onWorkspaceChanged: (listener) => {
    const handler = (_event: unknown, raw: unknown) =>
      listener(changeSchema.parse(raw))
    ipcRenderer.on('workspace:changed', handler)
    return () => ipcRenderer.removeListener('workspace:changed', handler)
  },
  onGmailStatus: (listener) => {
    const handler = (_event: unknown, raw: unknown) =>
      listener(gmailStatusSchema.parse(raw))
    ipcRenderer.on('gmail:status', handler)
    return () => ipcRenderer.removeListener('gmail:status', handler)
  },
  gmail: {
    status: () => invoke('gmail:status', gmailStatusSchema),
    configure: () => invoke('gmail:configure', gmailStatusSchema),
    connect: () => invoke('gmail:connect', gmailStatusSchema),
    cancel: () => invoke('gmail:cancel', gmailStatusSchema),
    disconnect: () => invoke('gmail:disconnect', gmailStatusSchema),
    list: (query, more) => invoke('gmail:list', changeSchema, { query, more }),
    check: () => invoke('gmail:check', changeSchema),
    open: (id) => invoke('gmail:open', z.boolean(), id),
  },
  workspace: {
    readThread: (id) => invoke('workspace:thread', changeSchema, id),
    startLive: () => invoke('workspace:live', changeSchema),
    get: () => invoke('workspace:get', workspaceSchema),
    startDemo: () => invoke('workspace:demo', changeSchema),
    saveItem: (item) => invoke('workspace:save', changeSchema, item),
    moveItem: (id, version, column, followUpAt) =>
      invoke('workspace:move', changeSchema, {
        id,
        version,
        column,
        ...(followUpAt ? { followUpAt } : {}),
      }),
    review: (id, title) =>
      invoke('workspace:review', changeSchema, { id, title }),
    undo: () => invoke('workspace:undo', changeSchema),
    track: (id) => invoke('workspace:track', changeSchema, id),
    saveDraft: (id, body) =>
      invoke('workspace:draft', changeSchema, { id, body }),
  },
}
contextBridge.exposeInMainWorld('loop', api)
