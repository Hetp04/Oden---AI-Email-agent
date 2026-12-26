import { create } from 'zustand'
import type { Item, Column } from '../../../shared/items'
import type { GmailStatus } from '../../../shared/gmail'
import {
  errorMessages,
  type Result,
  type Workspace,
  type WorkspaceChange,
} from '../../../shared/workspace'

interface WorkspaceState extends Workspace {
  listedThreadIds: string[] | null
  ready: boolean
  error: string | null
  saving: boolean
  gmail: GmailStatus
  scenario: 'ready' | 'loading' | 'error' | 'offline'
  load: () => Promise<void>
  subscribe: () => () => void
  start: () => Promise<boolean>
  live: () => Promise<boolean>
  save: (item: Item, description?: string) => Promise<boolean>
  move: (item: Item, column: Column, followUpAt?: string) => Promise<boolean>
  review: (id: string, title: string | null) => Promise<boolean>
  undo: () => Promise<boolean>
  track: (id: string) => Promise<boolean>
  readThread: (id: string) => Promise<boolean>
  saveDraft: (id: string, body: string) => Promise<boolean>
  setScenario: (scenario: WorkspaceState['scenario']) => void
  configure: () => Promise<boolean>
  connect: () => Promise<boolean>
  cancel: () => Promise<boolean>
  disconnect: () => Promise<boolean>
  listThreads: (query?: string, more?: boolean) => Promise<boolean>
  check: () => Promise<boolean>
  openGmail: (id: string) => Promise<boolean>
}
function merge<T extends { id: string }>(old: T[], changes: T[] = []): T[] {
  if (!changes.length) return old
  const entries = new Map(old.map((entry) => [entry.id, entry]))
  for (const change of changes) entries.set(change.id, change)
  return [...entries.values()]
}
const disconnected: GmailStatus = {
  configured: false,
  connected: false,
  email: null,
  scopes: [],
  lastChecked: null,
  state: 'disconnected',
  nextRetryAt: null,
  hasMore: false,
}
export const useWorkspace = create<WorkspaceState>((set) => {
  function apply(change: WorkspaceChange): void {
    set((state) =>
      change.replace
        ? {
            mode: change.mode ?? state.mode,
            listedThreadIds: null,
            items: change.items ?? [],
            threads: change.threads ?? [],
            suggestions: change.suggestions ?? [],
            activity: change.activity ?? [],
            drafts: change.drafts ?? {},
            started: change.started ?? false,
            canUndo: change.canUndo ?? false,
            scenario: 'ready',
          }
        : {
            listedThreadIds: change.listedThreadIds ?? state.listedThreadIds,
            items: change.removedItemIds
              ? merge(state.items, change.items).filter(
                  (item) => !change.removedItemIds?.includes(item.id),
                )
              : merge(state.items, change.items),
            threads: merge(state.threads, change.threads),
            suggestions: merge(state.suggestions, change.suggestions),
            activity: merge(state.activity, change.activity),
            drafts: change.drafts
              ? { ...state.drafts, ...change.drafts }
              : state.drafts,
            canUndo: change.canUndo ?? state.canUndo,
            started: change.started ?? state.started,
          },
    )
  }
  let pending = 0
  async function request<T>(
    action: () => Promise<Result<T>>,
    accept: (value: T) => void,
  ): Promise<boolean> {
    pending++
    set({ saving: true, error: null })
    try {
      const result = await action()
      if (!result.ok) {
        set({ error: errorMessages[result.code] })
        return false
      }
      accept(result.value)
      return true
    } catch {
      set({
        error:
          'Loop could not complete this request. Your previous data remains available.',
      })
      return false
    } finally {
      pending--
      set({ saving: pending > 0 })
    }
  }
  const command = (action: () => Promise<Result<WorkspaceChange>>) =>
    request(action, apply)
  const status = (action: () => Promise<Result<GmailStatus>>) =>
    request(action, (gmail) => set({ gmail }))
  return {
    listedThreadIds: null,
    mode: 'demo',
    items: [],
    threads: [],
    suggestions: [],
    activity: [],
    drafts: {},
    started: false,
    canUndo: false,
    ready: false,
    error: null,
    saving: false,
    gmail: disconnected,
    scenario: 'ready',
    load: async () => {
      const loaded = await request(
        () => window.loop.workspace.get(),
        (value) => set(value),
      )
      if (loaded) await status(() => window.loop.gmail.status())
      set({ ready: true })
    },
    subscribe: () => {
      const removeWorkspace = window.loop.onWorkspaceChanged(apply),
        removeStatus = window.loop.onGmailStatus((gmail) => set({ gmail }))
      return () => {
        removeWorkspace()
        removeStatus()
      }
    },
    start: () => command(() => window.loop.workspace.startDemo()),
    live: () => command(() => window.loop.workspace.startLive()),
    save: (item) => command(() => window.loop.workspace.saveItem(item)),
    move: (item, column, followUpAt) =>
      command(() =>
        window.loop.workspace.moveItem(
          item.id,
          item.version,
          column,
          followUpAt,
        ),
      ),
    review: (id, title) =>
      command(() => window.loop.workspace.review(id, title)),
    undo: () => command(() => window.loop.workspace.undo()),
    track: (id) => command(() => window.loop.workspace.track(id)),
    readThread: (id) => command(() => window.loop.workspace.readThread(id)),
    saveDraft: (id, body) =>
      command(() => window.loop.workspace.saveDraft(id, body)),
    setScenario: (scenario) => set({ scenario }),
    configure: () => status(() => window.loop.gmail.configure()),
    connect: () => status(() => window.loop.gmail.connect()),
    cancel: () => status(() => window.loop.gmail.cancel()),
    disconnect: () => status(() => window.loop.gmail.disconnect()),
    listThreads: (query = '', more = false) =>
      command(() => window.loop.gmail.list(query, more)),
    check: () => command(() => window.loop.gmail.check()),
    openGmail: (id) =>
      request(
        () => window.loop.gmail.open(id),
        () => undefined,
      ),
  }
})
