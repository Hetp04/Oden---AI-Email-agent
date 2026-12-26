import type { GmailStatus } from './gmail'
import type { Item, Column } from './items'
import type { Result, Workspace, WorkspaceChange } from './workspace'

export interface DesktopApi {
  readonly platform: 'desktop'
  onWorkspaceChanged: (
    listener: (change: WorkspaceChange) => void,
  ) => () => void
  onGmailStatus: (listener: (status: GmailStatus) => void) => () => void
  gmail: {
    status: () => Promise<Result<GmailStatus>>
    configure: () => Promise<Result<GmailStatus>>
    connect: () => Promise<Result<GmailStatus>>
    cancel: () => Promise<Result<GmailStatus>>
    disconnect: () => Promise<Result<GmailStatus>>
    list: (query: string, more: boolean) => Promise<Result<WorkspaceChange>>
    check: () => Promise<Result<WorkspaceChange>>
    open: (id: string) => Promise<Result<boolean>>
  }
  workspace: {
    startLive: () => Promise<Result<WorkspaceChange>>
    readThread: (id: string) => Promise<Result<WorkspaceChange>>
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
