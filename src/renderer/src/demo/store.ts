import { create } from 'zustand'
import type { Item } from '../../../shared/items'
import { createDemo, type DemoThread, type Suggestion } from './fixtures'

export interface Activity {
  id: string
  itemId: string
  text: string
  at: string
}
interface Snapshot {
  items: Item[]
  suggestions: Suggestion[]
  activity: Activity[]
}
interface DemoState extends Snapshot {
  threads: DemoThread[]
  drafts: Record<string, string>
  history: Snapshot[]
  started: boolean
  scenario: 'ready' | 'loading' | 'error' | 'offline'
  start: () => void
  save: (item: Item, description: string) => void
  review: (id: string, title: string | null) => void
  undo: () => void
  track: (id: string) => void
  saveDraft: (id: string, body: string) => void
  setScenario: (scenario: DemoState['scenario']) => void
}

function checkpoint(state: DemoState): Snapshot[] {
  return [
    ...state.history.slice(-19),
    {
      items: state.items,
      suggestions: state.suggestions,
      activity: state.activity,
    },
  ]
}

function event(itemId: string, text: string): Activity {
  return { id: crypto.randomUUID(), itemId, text, at: new Date().toISOString() }
}

// Deliberately ephemeral: Phase 2 replaces this fixture store with SQLite-backed commands.
export const useDemo = create<DemoState>((set) => ({
  ...createDemo(new Date()),
  activity: [],
  drafts: {},
  history: [],
  started: false,
  scenario: 'ready',
  start: () =>
    set({
      ...createDemo(new Date()),
      activity: [],
      drafts: {},
      history: [],
      started: true,
      scenario: 'ready',
    }),
  save: (item, description) =>
    set((state) => ({
      history: checkpoint(state),
      items: state.items.some((current) => current.id === item.id)
        ? state.items.map((current) =>
            current.id === item.id
              ? { ...item, version: current.version + 1 }
              : current,
          )
        : [...state.items, item],
      activity: [...state.activity, event(item.id, description)],
    })),
  review: (id, title) =>
    set((state) => {
      const suggestion = state.suggestions.find(
        (entry) => entry.id === id && entry.status === 'pending',
      )
      if (!suggestion) return state
      return {
        history: checkpoint(state),
        suggestions: state.suggestions.map((entry) =>
          entry.id === id
            ? { ...entry, status: title === null ? 'rejected' : 'approved' }
            : entry,
        ),
        items:
          title === null
            ? state.items
            : [...state.items, { ...suggestion.item, title }],
        activity: [
          ...state.activity,
          event(
            suggestion.item.id,
            title === null ? 'Suggestion rejected' : 'Suggestion approved',
          ),
        ],
      }
    }),
  undo: () =>
    set((state) => {
      const previous = state.history.at(-1)
      return previous
        ? { ...previous, history: state.history.slice(0, -1) }
        : state
    }),
  track: (id) =>
    set((state) => ({
      threads: state.threads.map((thread) =>
        thread.id === id ? { ...thread, tracked: !thread.tracked } : thread,
      ),
    })),
  saveDraft: (id, body) =>
    set((state) => ({ drafts: { ...state.drafts, [id]: body } })),
  setScenario: (scenario) => set({ scenario }),
}))
