import { afterEach, describe, expect, it, vi } from 'vitest'
import { randomBytes } from 'node:crypto'
import { openDatabase } from '../../src/main/db/database'
import { MailRepository } from '../../src/main/db/mail'
import { FieldEncryption } from '../../src/main/security/encryption'
import { syncAccount } from '../../src/main/sync/sync-account'
import {
  ProviderError,
  type MailProvider,
} from '../../src/main/integrations/provider'
import { GmailService } from '../../src/main/integrations/gmail/service'
import type { Thread } from '../../src/shared/workspace'

const thread: Thread = {
  id: 't1',
  subject: 'Request',
  person: 'Alex',
  email: 'alex@example.com',
  tracked: true,
  messages: [
    {
      id: 'm1',
      sender: 'Alex',
      body: 'Please send the report.',
      sentAt: '2026-12-26T10:00:00.000Z',
    },
  ],
}
function fixture() {
  const db = openDatabase(':memory:'),
    repo = new MailRepository(db, new FieldEncryption(randomBytes(32)))
  repo.setSetting('history-cursor', '100')
  repo.saveThread(thread)
  const provider: MailProvider = {
    profile: async () => ({ email: 'me@example.com', historyId: '500' }),
    list: async () => ({ threads: [] }),
    thread: vi.fn(async () => ({
      ...thread,
      messages: [
        ...thread.messages,
        {
          id: 'm2',
          sender: 'Alex',
          body: 'Here is the update.',
          sentAt: '2026-12-26T11:00:00.000Z',
        },
      ],
    })),
    changes: async () => ({ threadIds: [], historyId: '101' }),
  }
  return { db, repo, provider }
}
afterEach(() => vi.useRealTimers())
describe('selected-thread synchronization', () => {
  it('reads all history pages, fetches only selected threads and deduplicates replay jobs', async () => {
    const { db, repo, provider } = fixture()
    try {
      provider.changes = vi.fn(async (_cursor, page) =>
        page
          ? { threadIds: ['t1'], historyId: '103' }
          : {
              threadIds: ['unselected', 't1'],
              historyId: '102',
              nextPageToken: 'next',
            },
      )
      await syncAccount(provider, repo, () => true)
      expect(provider.thread).toHaveBeenCalledExactlyOnceWith('t1')
      expect(repo.setting('history-cursor')).toBe('103')
      await syncAccount(provider, repo, () => true)
      expect(db.prepare('SELECT count(*) AS count FROM jobs').get()).toEqual({
        count: 2,
      })
      expect(repo.thread('unselected')).toBeNull()
    } finally {
      db.close()
    }
  })
  it('keeps the old cursor on an interrupted sync and safely replays committed threads', async () => {
    const { db, repo, provider } = fixture()
    try {
      repo.saveThread({ ...thread, id: 't2', messages: [] })
      provider.changes = async () => ({
        threadIds: ['t1', 't2'],
        historyId: '110',
      })
      const getThread = provider.thread
      provider.thread = async (id) => {
        if (id === 't2') throw new ProviderError('network')
        return getThread(id)
      }
      await expect(syncAccount(provider, repo, () => true)).rejects.toThrow(
        'network',
      )
      expect(repo.setting('history-cursor')).toBe('100')
      expect(repo.thread('t1')?.messages).toHaveLength(2)
      provider.thread = async (id) => ({ ...(await getThread(id)), id })
      await syncAccount(provider, repo, () => true)
      expect(repo.setting('history-cursor')).toBe('110')
    } finally {
      db.close()
    }
  })
  it('recovers an expired history baseline and reconciles mail arriving during the refresh', async () => {
    const { db, repo, provider } = fixture()
    try {
      provider.changes = vi.fn(async (cursor) => {
        if (cursor === '100') throw new ProviderError('not-found')
        return { threadIds: ['t1'], historyId: '501' }
      })
      await syncAccount(provider, repo, () => true)
      expect(provider.changes).toHaveBeenCalledWith('500', undefined)
      expect(repo.setting('history-cursor')).toBe('501')
      expect(provider.thread).toHaveBeenCalledTimes(2)
    } finally {
      db.close()
    }
  })
  it('discards a late result after untracking and rejects a cancelled run before cursor advancement', async () => {
    const { db, repo, provider } = fixture()
    try {
      provider.changes = async () => ({ threadIds: ['t1'], historyId: '110' })
      provider.thread = async () => {
        repo.untrack('t1')
        return { ...thread, messages: [] }
      }
      await syncAccount(provider, repo, () => true)
      expect(repo.thread('t1')?.messages).toHaveLength(1)
      expect(repo.thread('t1')?.tracked).toBe(false)
      await expect(syncAccount(provider, repo, () => false)).rejects.toThrow(
        'cancelled',
      )
      expect(repo.setting('history-cursor')).toBe('110')
    } finally {
      db.close()
    }
  })
  it.each(['auth', 'rate'] as const)(
    'shows %s failures without looping on revoked authorization',
    async (kind) => {
      vi.useFakeTimers()
      const { db, repo, provider } = fixture()
      repo.setSecret('oauth-client', {
        client_id: 'test.apps.googleusercontent.com',
        client_secret: 'test',
      })
      repo.setSecret('oauth-tokens', {
        access_token: 'synthetic',
        refresh_token: 'synthetic',
        scope: 'https://www.googleapis.com/auth/gmail.readonly',
      })
      provider.changes = vi.fn(async () => {
        throw new ProviderError(kind)
      })
      const service = new GmailService(
        repo,
        () => undefined,
        () => undefined,
        () => provider,
      )
      try {
        service.resume()
        await vi.advanceTimersByTimeAsync(1)
        expect(service.status().state).toBe(
          kind === 'auth' ? 'reconnect' : 'rate-limited',
        )
        expect(service.status().nextRetryAt === null).toBe(kind === 'auth')
        if (kind === 'auth') {
          await vi.advanceTimersByTimeAsync(600_000)
          expect(provider.changes).toHaveBeenCalledTimes(1)
        }
      } finally {
        service.pause()
        db.close()
      }
    },
  )
})
