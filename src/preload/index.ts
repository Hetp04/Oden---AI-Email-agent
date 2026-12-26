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
  platform: 'desktop',
  workspace: {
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
