import type { Thread } from '../../shared/workspace'

export interface MailProvider {
  profile(): Promise<{ email: string; historyId: string }>
  list(
    query: string,
    pageToken?: string,
  ): Promise<{ threads: Thread[]; nextPageToken?: string }>
  thread(id: string): Promise<Thread>
  changes(
    cursor: string,
    pageToken?: string,
  ): Promise<{ threadIds: string[]; historyId: string; nextPageToken?: string }>
}
export class ProviderError extends Error {
  constructor(
    readonly kind:
      | 'auth'
      | 'rate'
      | 'network'
      | 'not-found'
      | 'cancelled'
      | 'configuration'
      | 'account',
  ) {
    super(kind)
  }
}
