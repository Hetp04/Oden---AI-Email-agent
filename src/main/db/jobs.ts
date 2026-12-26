import type Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { FieldEncryption } from '../security/encryption'

const jobRow = z.object({
  id: z.string(),
  type: z.string(),
  payload: z.instanceof(Buffer),
  attempts: z.number(),
})
export class JobQueue {
  constructor(
    private readonly db: Database.Database,
    private readonly encryption: FieldEncryption,
  ) {}
  enqueue(
    type: string,
    dedupKey: string,
    payload: unknown,
    runAfter: number,
  ): void {
    const id = randomUUID()
    this.db
      .prepare(
        'INSERT OR IGNORE INTO jobs(id,type,dedup_key,payload,run_after) VALUES(?,?,?,?,?)',
      )
      .run(
        id,
        type,
        dedupKey,
        this.encryption.encrypt(payload, `jobs:${id}`),
        runAfter,
      )
  }
  claim(
    now: number,
  ): { id: string; type: string; payload: unknown; attempts: number } | null {
    return this.db.transaction(() => {
      this.db
        .prepare(
          "UPDATE jobs SET state='pending',lease_until=NULL WHERE state='running' AND lease_until<=?",
        )
        .run(now)
      const raw = this.db
        .prepare(
          "SELECT id,type,payload,attempts FROM jobs WHERE state='pending' AND run_after<=? ORDER BY run_after,id LIMIT 1",
        )
        .get(now)
      if (!raw) return null
      const row = jobRow.parse(raw)
      this.db
        .prepare(
          "UPDATE jobs SET state='running',attempts=attempts+1,lease_until=? WHERE id=?",
        )
        .run(now + 60_000, row.id)
      return {
        id: row.id,
        type: row.type,
        payload: this.encryption.decrypt(row.payload, `jobs:${row.id}`),
        attempts: row.attempts + 1,
      }
    })()
  }
  finish(id: string): void {
    this.db
      .prepare(
        "UPDATE jobs SET state='done',lease_until=NULL WHERE id=? AND state='running'",
      )
      .run(id)
  }
  retry(id: string, runAfter: number, errorCode: string): void {
    this.db
      .prepare(
        "UPDATE jobs SET state='pending',run_after=?,lease_until=NULL,last_error_code=? WHERE id=? AND state='running'",
      )
      .run(runAfter, errorCode, id)
  }
}
