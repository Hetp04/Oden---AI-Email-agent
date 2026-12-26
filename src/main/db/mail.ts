import type Database from 'better-sqlite3'
import { z } from 'zod'
import { threadSchema, type Thread } from '../../shared/workspace'
import type { FieldEncryption } from '../security/encryption'
import { JobQueue } from './jobs'

export class MailRepository {
  constructor(
    private readonly db: Database.Database,
    private readonly encryption: FieldEncryption,
  ) {}
  setting(key: string): string | null {
    const row = this.db
      .prepare('SELECT value FROM settings WHERE key=?')
      .get(key)
    return row ? z.object({ value: z.string() }).parse(row).value : null
  }
  setSetting(key: string, value: string): void {
    this.db
      .prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)')
      .run(key, value)
  }
  secret(key: string): unknown {
    const value = this.setting(key)
    return value
      ? this.encryption.decrypt(Buffer.from(value, 'base64'), `settings:${key}`)
      : null
  }
  setSecret(key: string, value: unknown): void {
    this.setSetting(
      key,
      this.encryption.encrypt(value, `settings:${key}`).toString('base64'),
    )
  }
  removeSetting(key: string): void {
    this.db.prepare('DELETE FROM settings WHERE key=?').run(key)
  }
  trackedIds(): string[] {
    return z
      .array(z.object({ id: z.string() }))
      .parse(
        this.db
          .prepare('SELECT id FROM threads WHERE tracked=1 LIMIT 100')
          .all(),
      )
      .map((row) => row.id)
  }
  thread(id: string): Thread | null {
    const row = this.db
      .prepare('SELECT payload FROM threads WHERE id=?')
      .get(id)
    if (!row) return null
    const thread = threadSchema.parse(
      this.encryption.decrypt(
        z.object({ payload: z.instanceof(Buffer) }).parse(row).payload,
        `threads:${id}`,
      ),
    )
    const messages = this.db
      .prepare(
        'SELECT id,payload FROM messages WHERE thread_id=? ORDER BY sent_at DESC,id DESC LIMIT 200',
      )
      .all(id)
      .map((raw) => {
        const message = z
          .object({ id: z.string(), payload: z.instanceof(Buffer) })
          .parse(raw)
        return threadSchema.shape.messages.element.parse(
          this.encryption.decrypt(message.payload, `messages:${message.id}`),
        )
      })
      .reverse()
    return { ...thread, messages: messages.length ? messages : thread.messages }
  }
  saveThread(thread: Thread): Thread {
    return this.db.transaction(() => {
      const previous = this.thread(thread.id)
      const result =
        previous?.tracked && !thread.tracked
          ? { ...previous, subject: thread.subject, person: thread.person }
          : thread
      this.db
        .prepare(
          'INSERT INTO threads(id,tracked,payload) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET tracked=excluded.tracked,payload=excluded.payload',
        )
        .run(
          result.id,
          Number(result.tracked),
          this.encryption.encrypt(
            { ...result, messages: [] },
            `threads:${result.id}`,
          ),
        )
      const storedIds = new Set(
        z
          .array(z.object({ id: z.string() }))
          .parse(
            this.db
              .prepare('SELECT id FROM messages WHERE thread_id=?')
              .all(result.id),
          )
          .map((row) => row.id),
      )
      const previousMessages = new Map(
        previous?.messages.map((message) => [message.id, message]) ?? [],
      )
      for (const message of result.messages)
        if (
          !storedIds.has(message.id) ||
          JSON.stringify(previousMessages.get(message.id)) !==
            JSON.stringify(message)
        )
          this.db
            .prepare(
              'INSERT INTO messages(id,thread_id,sent_at,payload) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET sent_at=excluded.sent_at,payload=excluded.payload',
            )
            .run(
              message.id,
              result.id,
              message.sentAt,
              this.encryption.encrypt(message, `messages:${message.id}`),
            )
      this.db
        .prepare(
          'DELETE FROM messages WHERE thread_id=? AND id NOT IN (SELECT value FROM json_each(?))',
        )
        .run(
          result.id,
          JSON.stringify(result.messages.map((message) => message.id)),
        )
      if (result.tracked) {
        const seen = new Set(
          previous?.messages.map((message) => message.id) ?? [],
        )
        const jobs = new JobQueue(this.db, this.encryption)
        for (const message of result.messages)
          if (!seen.has(message.id))
            jobs.enqueue(
              'analyze',
              `message:${message.id}`,
              { threadId: result.id, messageId: message.id },
              Date.now(),
            )
      }
      return result
    })()
  }
  selectionVersion(id: string): string {
    return this.setting(`tracking:${id}`) ?? '0'
  }
  untrack(id: string): Thread {
    return this.db.transaction(() => {
      const thread = this.thread(id)
      if (!thread) throw new Error('Thread unavailable')
      this.setSetting(
        `tracking:${id}`,
        String(Number(this.selectionVersion(id)) + 1),
      )
      this.saveThread(thread)
      const updated = { ...thread, tracked: false }
      this.db
        .prepare('UPDATE threads SET tracked=0,payload=? WHERE id=?')
        .run(
          this.encryption.encrypt(
            { ...updated, messages: [] },
            `threads:${id}`,
          ),
          id,
        )
      return updated
    })()
  }
}
