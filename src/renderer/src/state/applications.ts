import { create } from 'zustand'
import type { JobsSnapshot, Application } from '../../../shared/applications'
import { errorMessages, type Result } from '../../../shared/workspace'

interface JobsState extends JobsSnapshot {
  ready: boolean
  busy: boolean
  error: string | null
  run: (action: () => Promise<Result<JobsSnapshot>>) => Promise<boolean>
  initialize: () => Promise<boolean>
  load: () => Promise<boolean>
  save: (application: Application) => Promise<boolean>
}
export const useJobs = create<JobsState>((set, get) => ({
  applications: [],
  history: [],
  chat: [],
  drafts: {},
  initialized: false,
  canUndo: false,
  ai: { enabled: false, configured: false, model: 'claude-haiku-5-5' },
  ready: false,
  busy: false,
  error: null,
  run: async (action) => {
    set({ busy: true, error: null })
    try {
      const result = await action()
      if (!result.ok) {
        set({ error: errorMessages[result.code] })
        return false
      }
      set(result.value)
      return true
    } catch {
      set({
        error:
          'The request could not be completed. Check your connection and AI configuration, then try again.',
      })
      return false
    } finally {
      set({ busy: false, ready: true })
    }
  },
  initialize: () => get().run(() => window.loop.jobs.initialize()),
  load: () => get().run(() => window.loop.jobs.get()),
  save: (application) => get().run(() => window.loop.jobs.save(application)),
}))
