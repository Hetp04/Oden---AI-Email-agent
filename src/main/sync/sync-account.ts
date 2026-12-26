import type { Thread } from '../../shared/workspace'
import { ProviderError, type MailProvider } from '../integrations/provider'
import type { MailRepository } from '../db/mail'

export async function syncAccount(
  provider: MailProvider,
  repository: MailRepository,
  stillActive: () => boolean,
): Promise<Thread[]> {
  let cursor = repository.setting('history-cursor')
  const updated: Thread[] = []
  async function refresh(ids: Iterable<string>): Promise<void> {
    for (const id of ids) {
      if (!stillActive()) throw new ProviderError('cancelled')
      if (!repository.thread(id)?.tracked) continue
      const selectionVersion = repository.selectionVersion(id)
      let thread: Thread
      try {
        thread = await provider.thread(id)
      } catch (error) {
        if (!(error instanceof ProviderError) || error.kind !== 'not-found')
          throw error
        const existing = repository.thread(id)
        if (!existing) continue
        thread = { ...existing, messages: [] }
      }
      if (!stillActive()) throw new ProviderError('cancelled')
      if (
        repository.thread(id)?.tracked &&
        repository.selectionVersion(id) === selectionVersion
      )
        updated.push(repository.saveThread(thread))
    }
  }
  for (let recovery = 0; recovery < 2; recovery++) {
    if (!cursor) {
      cursor = (await provider.profile()).historyId
      await refresh(repository.trackedIds())
    }
    try {
      let next: string | undefined
      let finalCursor = cursor
      const ids = new Set<string>(),
        tracked = new Set(repository.trackedIds())
      const pages = new Set<string>()
      do {
        if (next && pages.has(next)) throw new ProviderError('network')
        if (next) pages.add(next)
        const page = await provider.changes(cursor, next)
        for (const id of page.threadIds) if (tracked.has(id)) ids.add(id)
        finalCursor = page.historyId
        next = page.nextPageToken
        if (!stillActive()) throw new ProviderError('cancelled')
      } while (next)
      await refresh(ids)
      if (!stillActive()) throw new ProviderError('cancelled')
      repository.setSetting('history-cursor', finalCursor)
      repository.setSetting('last-checked', new Date().toISOString())
      return updated
    } catch (error) {
      if (
        !(error instanceof ProviderError) ||
        error.kind !== 'not-found' ||
        recovery > 0
      )
        throw error
      cursor = null
    }
  }
  return updated
}
