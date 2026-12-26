import type { Item, Column } from './items'
import type { Result, Workspace, WorkspaceChange } from './workspace'

export interface DesktopApi {
  readonly platform: 'desktop'
  workspace: {
    get: () => Promise<Result<Workspace>>
    startDemo: () => Promise<Result<WorkspaceChange>>
    saveItem: (item: Item) => Promise<Result<WorkspaceChange>>
    moveItem: (
      id: string,
      version: number,
      column: Column,
      followUpAt?: string,
    ) => Promise<Result<WorkspaceChange>>
    review: (
      id: string,
      title: string | null,
    ) => Promise<Result<WorkspaceChange>>
    undo: () => Promise<Result<WorkspaceChange>>
    track: (id: string) => Promise<Result<WorkspaceChange>>
    saveDraft: (id: string, body: string) => Promise<Result<WorkspaceChange>>
  }
}
