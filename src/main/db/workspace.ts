import { MailRepository } from './mail'
import type Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { moveItem, type Column, type Item } from '../../shared/items'
import {
  activitySchema,
  itemSchema,
  suggestionSchema,
  threadSchema,
  type Workspace,
  type WorkspaceChange,
  type Activity,
} from '../../shared/workspace'
import { createDemo } from '../demo/fixtures'
import type { FieldEncryption } from '../security/encryption'

const rowSchema = z.object({ id: z.string(), payload: z.instanceof(Buffer) })
const eventSchema = z.object({
  activity: activitySchema,
  before: itemSchema.nullable(),
  after: itemSchema.nullable(),
  suggestionBefore: suggestionSchema.nullable(),
})
export class StaleEditError extends Error {}

export class WorkspaceRepository {
  constructor(
    private readonly db: Database.Database,
    private readonly encryption: FieldEncryption,
    private readonly mode: 'demo' | 'live' = 'demo',
  ) {}

  private readRows<T>(
    table: 'items' | 'threads' | 'suggestions',
    schema: z.ZodType<T>,
  ): T[] {
    return this.db
      .prepare(`SELECT id,payload FROM ${table} LIMIT 1000`)
      .all()
      .map((raw) => {
        const row = rowSchema.parse(raw)
        return schema.parse(
          this.encryption.decrypt(row.payload, `${table}:${row.id}`),
        )
      })
  }
  getItem(id: string): Item | null {
    const raw = this.db
      .prepare('SELECT id,payload FROM items WHERE id=?')
      .get(id)
    if (!raw) return null
    const row = rowSchema.parse(raw)
    return itemSchema.parse(this.encryption.decrypt(row.payload, `items:${id}`))
  }
  private writeItem(item: Item): void {
    this.db
      .prepare(
        'INSERT INTO items(id,thread_id,state,owner,follow_up_at,version,payload) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET thread_id=excluded.thread_id,state=excluded.state,owner=excluded.owner,follow_up_at=excluded.follow_up_at,version=excluded.version,payload=excluded.payload',
      )
      .run(
        item.id,
        item.threadId,
        item.state,
        item.owner,
        item.followUpAt,
        item.version,
        this.encryption.encrypt(item, `items:${item.id}`),
      )
  }
  private record(
    before: Item | null,
    after: Item | null,
    text: string,
    suggestionBefore: z.infer<typeof suggestionSchema> | null = null,
  ): Activity {
    const activity: Activity = {
      id: randomUUID(),
      itemId: after?.id ?? before?.id ?? suggestionBefore?.item.id ?? '',
      text,
      at: new Date().toISOString(),
    }
    this.db
      .prepare('INSERT INTO events(id,item_id,at,payload) VALUES(?,?,?,?)')
      .run(
        activity.id,
        activity.itemId,
        activity.at,
        this.encryption.encrypt(
          { activity, before, after, suggestionBefore },
          `events:${activity.id}`,
        ),
      )
    return activity
  }
  snapshot(): Workspace {
    const activity = this.db
      .prepare('SELECT id,payload FROM events ORDER BY at DESC LIMIT 1000')
      .all()
      .map((raw) => {
        const row = rowSchema.parse(raw)
        return eventSchema.parse(
          this.encryption.decrypt(row.payload, `events:${row.id}`),
        ).activity
      })
      .reverse()
    const drafts: Record<string, string> = {}
    for (const raw of this.db
      .prepare('SELECT item_id AS id,payload FROM drafts LIMIT 1000')
      .all()) {
      const row = rowSchema.parse(raw)
      drafts[row.id] = z
        .string()
        .parse(this.encryption.decrypt(row.payload, `drafts:${row.id}`))
    }
    return {
      mode: this.mode,
      items: this.readRows('items', itemSchema),
      threads: this.readRows('threads', threadSchema),
      suggestions: this.readRows('suggestions', suggestionSchema),
      activity,
      drafts,
      started: !!this.db
        .prepare("SELECT 1 FROM settings WHERE key='started'")
        .get(),
      canUndo: !!this.db
        .prepare('SELECT 1 FROM events WHERE undone=0 LIMIT 1')
        .get(),
    }
  }
  startDemo(): WorkspaceChange {
    if (this.mode !== 'demo') throw new Error('Demo fixtures are isolated')
    this.db.transaction(() => {
      this.db.exec(
        'DELETE FROM drafts; DELETE FROM notifications; DELETE FROM events; DELETE FROM suggestions; DELETE FROM items; DELETE FROM threads; DELETE FROM jobs;',
      )
      const demo = createDemo(new Date())
      const mail = new MailRepository(this.db, this.encryption)
      for (const thread of demo.threads) mail.saveThread(thread)
      this.db.prepare('DELETE FROM jobs').run()
      for (const item of demo.items) this.writeItem(item)
      for (const suggestion of demo.suggestions)
        this.db
          .prepare('INSERT INTO suggestions(id,status,payload) VALUES(?,?,?)')
          .run(
            suggestion.id,
            suggestion.status,
            this.encryption.encrypt(suggestion, `suggestions:${suggestion.id}`),
          )
      this.db
        .prepare(
          "INSERT OR REPLACE INTO settings(key,value) VALUES('started','true')",
        )
        .run()
    })()
    return { ...this.snapshot(), replace: true }
  }
  save(item: Item): WorkspaceChange {
    return this.db.transaction(() => {
      const before = this.getItem(item.id)
      if (
        (before && before.version !== item.version) ||
        (!before && item.version !== 1)
      )
        throw new StaleEditError()
      const after = { ...item, version: before ? before.version + 1 : 1 }
      this.writeItem(after)
      const text = !before
        ? 'Card created'
        : before.state !== after.state
          ? `Card ${after.state === 'done' ? 'completed' : after.state === 'archived' ? 'archived' : 'reopened'}`
          : before.snoozedUntil !== after.snoozedUntil
            ? after.snoozedUntil
              ? 'Card snoozed'
              : 'Card unsnoozed'
            : 'Card edited'
      return {
        items: [after],
        activity: [this.record(before, after, text)],
        canUndo: true,
      }
    })()
  }
  move(
    id: string,
    version: number,
    column: Column,
    followUpAt?: string,
  ): WorkspaceChange {
    const item = this.getItem(id)
    if (!item || item.version !== version) throw new StaleEditError()
    return this.save(moveItem(item, column, new Date(), followUpAt))
  }
  review(id: string, title: string | null): WorkspaceChange {
    return this.db.transaction(() => {
      const row = rowSchema.parse(
        this.db
          .prepare(
            "SELECT id,payload FROM suggestions WHERE id=? AND status='pending'",
          )
          .get(id),
      )
      const before = suggestionSchema.parse(
        this.encryption.decrypt(row.payload, `suggestions:${id}`),
      )
      const suggestion = {
        ...before,
        status: title === null ? ('rejected' as const) : ('approved' as const),
      }
      this.db
        .prepare('UPDATE suggestions SET status=?,payload=? WHERE id=?')
        .run(
          suggestion.status,
          this.encryption.encrypt(suggestion, `suggestions:${id}`),
          id,
        )
      const item = title === null ? null : { ...before.item, title }
      if (item) {
        if (this.getItem(item.id)) throw new StaleEditError()
        this.writeItem(item)
      }
      return {
        suggestions: [suggestion],
        items: item ? [item] : [],
        activity: [
          this.record(
            null,
            item,
            title === null ? 'Suggestion rejected' : 'Suggestion approved',
            before,
          ),
        ],
        canUndo: true,
      }
    })()
  }
  undo(): WorkspaceChange {
    return this.db.transaction(() => {
      const raw = this.db
        .prepare(
          'SELECT id,payload FROM events WHERE undone=0 ORDER BY at DESC,rowid DESC LIMIT 1',
        )
        .get()
      if (!raw) return { canUndo: false }
      const row = rowSchema.parse(raw)
      const event = eventSchema.parse(
        this.encryption.decrypt(row.payload, `events:${row.id}`),
      )
      const current = this.getItem(event.activity.itemId)
      if (event.after && current?.version !== event.after.version)
        throw new StaleEditError()
      const restored = event.before
        ? { ...event.before, version: (current?.version ?? 0) + 1 }
        : null
      if (restored) this.writeItem(restored)
      else if (event.after) {
        this.db
          .prepare('DELETE FROM drafts WHERE item_id=?')
          .run(event.after.id)
        this.db
          .prepare('DELETE FROM notifications WHERE item_id=?')
          .run(event.after.id)
        this.db.prepare('DELETE FROM items WHERE id=?').run(event.after.id)
      }
      if (event.suggestionBefore)
        this.db
          .prepare('UPDATE suggestions SET status=?,payload=? WHERE id=?')
          .run(
            event.suggestionBefore.status,
            this.encryption.encrypt(
              event.suggestionBefore,
              `suggestions:${event.suggestionBefore.id}`,
            ),
            event.suggestionBefore.id,
          )
      this.db.prepare('UPDATE events SET undone=1 WHERE id=?').run(row.id)
      const activity = this.record(current, restored, 'Undo applied')
      this.db.prepare('UPDATE events SET undone=1 WHERE id=?').run(activity.id)
      return {
        items: restored ? [restored] : [],
        removedItemIds: !restored && event.after ? [event.after.id] : [],
        suggestions: event.suggestionBefore ? [event.suggestionBefore] : [],
        activity: [activity],
        canUndo: !!this.db
          .prepare('SELECT 1 FROM events WHERE undone=0 LIMIT 1')
          .get(),
      }
    })()
  }
  readThread(id: string): WorkspaceChange {
    const thread = new MailRepository(this.db, this.encryption).thread(id)
    return { threads: thread ? [thread] : [] }
  }
  track(id: string): WorkspaceChange {
    const mail = new MailRepository(this.db, this.encryption),
      thread = mail.thread(id)
    if (!thread) throw new StaleEditError()
    return {
      threads: [
        thread.tracked
          ? mail.untrack(id)
          : mail.saveThread({ ...thread, tracked: true }),
      ],
    }
  }
  saveDraft(id: string, body: string): WorkspaceChange {
    if (!this.getItem(id)) throw new StaleEditError()
    this.db
      .prepare(
        'INSERT INTO drafts(item_id,revision,payload) VALUES(?,1,?) ON CONFLICT(item_id) DO UPDATE SET revision=revision+1,payload=excluded.payload',
      )
      .run(id, this.encryption.encrypt(body, `drafts:${id}`))
    return { drafts: { [id]: body } }
  }
}
