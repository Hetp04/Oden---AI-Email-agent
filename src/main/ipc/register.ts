import { ProviderError } from '../integrations/provider'
import type { PublicError, WorkspaceChange } from '../../shared/workspace'
const providerCodes: Record<ProviderError['kind'], PublicError> = {
  auth: 'AUTH_REQUIRED',
  rate: 'RATE_LIMITED',
  network: 'NETWORK_ERROR',
  'not-found': 'NETWORK_ERROR',
  cancelled: 'OAUTH_CANCELLED',
  configuration: 'CONFIGURATION_ERROR',
  account: 'ACCOUNT_MISMATCH',
}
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

export function createHandlers(developmentUrl?: string) {
  return function handle<I, O>(
    channel: string,
    input: z.ZodType<I>,
    output: z.ZodType<O>,
    action: (input: I) => O | Promise<O>,
  ): void {
    ipcMain.handle(channel, async (event, raw): Promise<Result<O>> => {
      if (!trusted(event, developmentUrl))
        return { ok: false, code: 'UNAUTHORIZED' }
      const parsed = input.safeParse(raw)
      if (!parsed.success) return { ok: false, code: 'INVALID_REQUEST' }
      try {
        return { ok: true, value: output.parse(await action(parsed.data)) }
      } catch (error) {
        return {
          ok: false,
          code:
            error instanceof StaleEditError
              ? 'STALE_EDIT'
              : error instanceof ProviderError
                ? providerCodes[error.kind]
                : error instanceof z.ZodError
                  ? 'CONFIGURATION_ERROR'
                  : 'STORAGE_ERROR',
        }
      }
    })
  }
}

export function registerWorkspace(
  repository: () => WorkspaceRepository,
  startDemo: () => WorkspaceChange,
  track: (id: string) => WorkspaceChange | Promise<WorkspaceChange>,
  developmentUrl?: string,
): void {
  const handle = createHandlers(developmentUrl)
  handle('workspace:thread', idSchema, changeSchema, (id) =>
    repository().readThread(id),
  )
  handle('workspace:get', z.undefined(), workspaceSchema, () =>
    repository().snapshot(),
  )
  handle('workspace:demo', z.undefined(), changeSchema, () => startDemo())
  handle('workspace:save', itemSchema, changeSchema, (item) =>
    repository().save(item),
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
      repository().move(id, version, column, followUpAt),
  )
  handle(
    'workspace:review',
    z.strictObject({
      id: idSchema,
      title: z.string().trim().min(1).max(240).nullable(),
    }),
    changeSchema,
    ({ id, title }) => repository().review(id, title),
  )
  handle('workspace:undo', z.undefined(), changeSchema, () =>
    repository().undo(),
  )
  handle('workspace:track', idSchema, changeSchema, (id) => track(id))
  handle(
    'workspace:draft',
    z.strictObject({ id: idSchema, body: z.string().max(50_000) }),
    changeSchema,
    ({ id, body }) => repository().saveDraft(id, body),
  )
}
