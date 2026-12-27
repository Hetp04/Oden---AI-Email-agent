import type Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  applicationSchema,
  chatSchema,
  historySchema,
  type Application,
  type JobsSnapshot,
} from '../../shared/applications'
import type { FieldEncryption } from '../security/encryption'
import { MailRepository } from './mail'
import { StaleEditError } from './workspace'
import { jobDemo } from '../demo/applications'

const rowSchema = z.object({ id: z.string(), payload: z.instanceof(Buffer) })
const eventSchema = z.object({
  history: historySchema,
  before: applicationSchema.nullable(),
  after: applicationSchema,
})
export class ApplicationRepository {
  readonly mail: MailRepository
  constructor(
    private db: Database.Database,
    private encryption: FieldEncryption,
    readonly mode: 'demo' | 'live',
  ) {
    this.mail = new MailRepository(db, encryption)
  }
  private decode<T>(raw: unknown, table: string, schema: z.ZodType<T>): T {
    const row = rowSchema.parse(raw)
    return schema.parse(
      this.encryption.decrypt(row.payload, `${table}:${row.id}`),
    )
  }
  get(id: string): Application | null {
    const row = this.db
      .prepare('SELECT id,payload FROM applications WHERE id=?')
      .get(id)
    return row ? this.decode(row, 'applications', applicationSchema) : null
  }
  private write(app: Application): void {
    this.db
      .prepare(
        'INSERT INTO applications(id,stage,archived,updated_at,payload) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET stage=excluded.stage,archived=excluded.archived,updated_at=excluded.updated_at,payload=excluded.payload',
      )
      .run(
        app.id,
        app.stage,
        Number(app.archived),
        app.updatedAt,
        this.encryption.encrypt(app, `applications:${app.id}`),
      )
  }
  snapshot(): JobsSnapshot {
    const drafts: Record<string, string> = {}
    for (const raw of this.db
      .prepare('SELECT id,payload FROM application_drafts')
      .all()) {
      const row = rowSchema.parse(raw)
      drafts[row.id] = this.decode(row, 'application_drafts', z.string())
    }
    return {
      applications: this.db
        .prepare(
          'SELECT id,payload FROM applications ORDER BY updated_at DESC LIMIT 1000',
        )
        .all()
        .map((r) => this.decode(r, 'applications', applicationSchema)),
      history: this.db
        .prepare(
          'SELECT id,payload FROM application_events ORDER BY rowid DESC LIMIT 1000',
        )
        .all()
        .map((r) => this.decode(r, 'application_events', eventSchema).history),
      chat: this.db
        .prepare(
          'SELECT id,payload FROM assistant_messages ORDER BY rowid DESC LIMIT 100',
        )
        .all()
        .reverse()
        .map((r) => this.decode(r, 'assistant_messages', chatSchema)),
      drafts,
      initialized: this.mail.setting('jobs-initialized') === 'true',
      canUndo: !!this.db
        .prepare('SELECT 1 FROM application_events WHERE undone=0 LIMIT 1')
        .get(),
      ai: {
        enabled: this.mail.setting('ai-enabled') === 'true',
        configured: !!this.mail.secret('ai-key'),
        model: this.mail.setting('ai-model') ?? 'claude-haiku-5-5',
      },
    }
  }
  initialize(): JobsSnapshot {
    if (this.mail.setting('jobs-initialized')) return this.snapshot()
    this.db.transaction(() => {
      if (this.mode === 'demo') {
        const demo = jobDemo()
        for (const thread of demo.threads) this.mail.saveThread(thread)
        for (const app of demo.applications) this.write(app)
      }
      this.mail.setSetting('jobs-initialized', 'true')
    })()
    return this.snapshot()
  }
  save(raw: Application): JobsSnapshot {
    const app = applicationSchema.parse(raw)
    this.db.transaction(() => {
      const before = this.get(app.id)
      if (before ? before.version !== app.version : app.version !== 1)
        throw new StaleEditError()
      for (const id of app.threadIds)
        if (!this.mail.thread(id)) throw new Error('Unknown thread')
      const after = {
        ...app,
        version: before ? before.version + 1 : 1,
        createdAt: before?.createdAt ?? app.createdAt,
        updatedAt: new Date().toISOString(),
        closedReason:
          app.stage === 'Closed' ? (app.closedReason ?? 'Other') : null,
      }
      this.write(after)
      const text = !before
        ? 'Application created'
        : before.archived !== after.archived
          ? after.archived
            ? 'Application archived'
            : 'Application restored'
          : before.stage !== after.stage
            ? `Moved from ${before.stage} to ${after.stage}`
            : 'Application updated'
      const history = {
        id: randomUUID(),
        applicationId: app.id,
        text,
        at: after.updatedAt,
      }
      this.db
        .prepare('INSERT INTO application_events(id,payload) VALUES(?,?)')
        .run(
          history.id,
          this.encryption.encrypt(
            { history, before, after },
            `application_events:${history.id}`,
          ),
        )
    })()
    return this.snapshot()
  }
  undo(): JobsSnapshot {
    this.db.transaction(() => {
      const raw = this.db
        .prepare(
          'SELECT id,payload FROM application_events WHERE undone=0 ORDER BY rowid DESC LIMIT 1',
        )
        .get()
      if (!raw) return
      const event = this.decode(raw, 'application_events', eventSchema)
      const current = this.get(event.after.id)
      if (current?.version !== event.after.version) throw new StaleEditError()
      if (event.before)
        this.write({
          ...event.before,
          version: current.version + 1,
          updatedAt: new Date().toISOString(),
        })
      else
        this.db
          .prepare('DELETE FROM applications WHERE id=?')
          .run(event.after.id)
      this.db
        .prepare('UPDATE application_events SET undone=1 WHERE id=?')
        .run(event.history.id)
    })()
    return this.snapshot()
  }
  draft(id: string, body: string): JobsSnapshot {
    if (!this.get(id)) throw new StaleEditError()
    this.db
      .prepare(
        'INSERT OR REPLACE INTO application_drafts(id,payload) VALUES(?,?)',
      )
      .run(id, this.encryption.encrypt(body, `application_drafts:${id}`))
    return this.snapshot()
  }
  chat(
    role: 'user' | 'assistant',
    text: string,
    applicationIds: string[] = [],
  ): void {
    const message = {
      id: randomUUID(),
      role,
      text,
      applicationIds,
      at: new Date().toISOString(),
    }
    this.db
      .prepare('INSERT INTO assistant_messages(id,payload) VALUES(?,?)')
      .run(
        message.id,
        this.encryption.encrypt(message, `assistant_messages:${message.id}`),
      )
  }
  clearChat(): JobsSnapshot {
    this.db.prepare('DELETE FROM assistant_messages').run()
    return this.snapshot()
  }
  clear(): JobsSnapshot {
    this.db.transaction(() =>
      this.db.exec(
        'DELETE FROM application_drafts; DELETE FROM applications; DELETE FROM application_events; DELETE FROM assistant_messages;',
      ),
    )()
    return this.snapshot()
  }
}
