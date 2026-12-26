import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { z } from 'zod'
import { columns } from '../../shared/items'
import {
  changeSchema,
  idSchema,
  itemSchema,
  workspaceSchema,
  type Result,
} from '../../shared/workspace'
import { StaleEditError, type WorkspaceRepository } from '../db/workspace'

function trusted(event: IpcMainInvokeEvent, developmentUrl?: string): boolean {
  const frame = event.senderFrame
  if (!frame || frame !== event.sender.mainFrame) return false
  try {
    const url = new URL(frame.url)
    return developmentUrl
      ? url.origin === new URL(developmentUrl).origin
      : url.protocol === 'loop:' &&
          url.host === 'app' &&
          url.pathname === '/index.html'
  } catch {
    return false
  }
}

export function registerWorkspace(
  repository: WorkspaceRepository,
  developmentUrl?: string,
): void {
  function handle<I, O>(
    channel: string,
    input: z.ZodType<I>,
    output: z.ZodType<O>,
    action: (input: I) => O,
  ): void {
    ipcMain.handle(channel, (event, raw): Result<O> => {
      if (!trusted(event, developmentUrl))
        return { ok: false, code: 'UNAUTHORIZED' }
      const parsed = input.safeParse(raw)
      if (!parsed.success) return { ok: false, code: 'INVALID_REQUEST' }
      try {
        return { ok: true, value: output.parse(action(parsed.data)) }
      } catch (error) {
        return {
          ok: false,
          code:
            error instanceof StaleEditError ? 'STALE_EDIT' : 'STORAGE_ERROR',
        }
      }
    })
  }
  handle('workspace:get', z.undefined(), workspaceSchema, () =>
    repository.snapshot(),
  )
  handle('workspace:demo', z.undefined(), changeSchema, () =>
    repository.startDemo(),
  )
  handle('workspace:save', itemSchema, changeSchema, (item) =>
    repository.save(item),
  )
  handle(
    'workspace:move',
    z.strictObject({
      id: idSchema,
      version: z.int().positive(),
      column: z.enum(columns),
      followUpAt: z.iso.datetime().optional(),
    }),
    changeSchema,
    ({ id, version, column, followUpAt }) =>
      repository.move(id, version, column, followUpAt),
  )
  handle(
    'workspace:review',
    z.strictObject({
      id: idSchema,
      title: z.string().trim().min(1).max(240).nullable(),
    }),
    changeSchema,
    ({ id, title }) => repository.review(id, title),
  )
  handle('workspace:undo', z.undefined(), changeSchema, () => repository.undo())
  handle('workspace:track', idSchema, changeSchema, (id) =>
    repository.track(id),
  )
  handle(
    'workspace:draft',
    z.strictObject({ id: idSchema, body: z.string().max(50_000) }),
    changeSchema,
    ({ id, body }) => repository.saveDraft(id, body),
  )
}
