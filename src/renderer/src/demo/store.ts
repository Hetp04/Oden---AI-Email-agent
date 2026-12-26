import { create } from 'zustand'
import type { Item, Column } from '../../../shared/items'
import {
  errorMessages,
  type Result,
  type Workspace,
  type WorkspaceChange,
} from '../../../shared/workspace'

interface WorkspaceState extends Workspace {
  ready: boolean
  error: string | null
  saving: boolean
  scenario: 'ready' | 'loading' | 'error' | 'offline'
  load: () => Promise<void>
  start: () => Promise<boolean>
  save: (item: Item, description?: string) => Promise<boolean>
  move: (item: Item, column: Column, followUpAt?: string) => Promise<boolean>
  review: (id: string, title: string | null) => Promise<boolean>
  undo: () => Promise<boolean>
  track: (id: string) => Promise<boolean>
  saveDraft: (id: string, body: string) => Promise<boolean>
  setScenario: (scenario: WorkspaceState['scenario']) => void
}
function merge<T extends { id: string }>(old: T[], changes: T[] = []): T[] {
  const byId = new Map(old.map((entry) => [entry.id, entry]))
  for (const change of changes) byId.set(change.id, change)
  return [...byId.values()]
}
export const useDemo = create<WorkspaceState>((set, get) => {
  async function command(
    action: () => Promise<Result<WorkspaceChange>>,
  ): Promise<boolean> {
    set({ saving: true, error: null })
    try {
      const result = await action()
      if (!result.ok) {
        set({ error: errorMessages[result.code] })
        return false
      }
      const change = result.value
      set((state) =>
        change.replace
          ? {
              items: change.items ?? [],
              threads: change.threads ?? [],
              suggestions: change.suggestions ?? [],
              activity: change.activity ?? [],
              drafts: change.drafts ?? {},
              started: change.started ?? false,
              canUndo: change.canUndo ?? false,
            }
          : {
              items: merge(state.items, change.items).filter(
                (item) => !change.removedItemIds?.includes(item.id),
              ),
              threads: merge(state.threads, change.threads),
              suggestions: merge(state.suggestions, change.suggestions),
              activity: merge(state.activity, change.activity),
              drafts: { ...state.drafts, ...change.drafts },
              canUndo: change.canUndo ?? state.canUndo,
              started: change.started ?? state.started,
            },
      )
      return true
    } catch {
      set({
        error:
          'Loop could not communicate with local storage. Please try again.',
      })
      return false
    } finally {
      set({ saving: false })
    }
  }
  return {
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
    scenario: 'ready',
    load: async () => {
      try {
        const result = await window.loop.workspace.get()
        if (result.ok) set({ ...result.value, ready: true })
        else set({ ready: true, error: errorMessages[result.code] })
      } catch {
        set({ ready: true, error: 'Local storage could not be opened.' })
      }
    },
    start: () => command(() => window.loop.workspace.startDemo()),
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
    saveDraft: (id, body) =>
      command(() => window.loop.workspace.saveDraft(id, body)),
    setScenario: (scenario) => {
      if (get().scenario !== scenario) set({ scenario })
    },
  }
})
