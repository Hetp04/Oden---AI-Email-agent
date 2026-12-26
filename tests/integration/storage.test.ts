import { afterEach, describe, expect, it } from 'vitest'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openDatabase } from '../../src/main/db/database'
import {
  WorkspaceRepository,
  StaleEditError,
} from '../../src/main/db/workspace'
import { FieldEncryption } from '../../src/main/security/encryption'
import { JobQueue } from '../../src/main/db/jobs'

const directories: string[] = []
afterEach(() => {
  for (const path of directories.splice(0))
    rmSync(path, { recursive: true, force: true })
})
describe('durable workspace', () => {
  it('retains edits and drafts across reopen and does not store sensitive text in plaintext', () => {
    const dir = mkdtempSync(join(tmpdir(), 'loop-db-'))
    directories.push(dir)
    const path = join(dir, 'demo.sqlite'),
      cipher = new FieldEncryption(randomBytes(32))
    let db = openDatabase(path),
      repo = new WorkspaceRepository(db, cipher)
    repo.startDemo()
    const item = repo.getItem('review')
    if (!item) throw new Error('Fixture missing')
    repo.save({ ...item, title: 'Confidential deliverable 92731' })
    repo.saveDraft(item.id, 'Private draft 12357')
    expect(() => repo.save({ ...item, title: 'Stale overwrite' })).toThrow(
      StaleEditError,
    )
    db.close()
    expect(
      readFileSync(path).includes(Buffer.from('Confidential deliverable')),
    ).toBe(false)
    expect(readFileSync(path).includes(Buffer.from('Private draft'))).toBe(
      false,
    )
    db = openDatabase(path)
    repo = new WorkspaceRepository(db, cipher)
    expect(repo.snapshot().drafts.review).toBe('Private draft 12357')
    expect(repo.getItem('review')?.title).toBe('Confidential deliverable 92731')
    repo.undo()
    expect(repo.getItem('review')?.title).toBe(item.title)
    expect(repo.getItem('review')?.version).toBe(3)
    db.close()
  })
  it('deduplicates reviews and recovers leased jobs without re-enqueuing completion', () => {
    const db = openDatabase(':memory:'),
      cipher = new FieldEncryption(randomBytes(32))
    try {
      const repo = new WorkspaceRepository(db, cipher)
      repo.startDemo()
      repo.review('suggest-accessibility', 'Include accessibility')
      expect(() => repo.review('suggest-accessibility', 'Duplicate')).toThrow()
      expect(
        repo.snapshot().items.filter((item) => item.id === 'accessibility'),
      ).toHaveLength(1)
      const jobs = new JobQueue(db, cipher)
      jobs.enqueue('analyze', 'thread:one', { message: 'one' }, 100)
      jobs.enqueue('analyze', 'thread:one', { message: 'one' }, 100)
      const job = jobs.claim(100)
      expect(job?.attempts).toBe(1)
      expect(jobs.claim(101)).toBeNull()
      const recovered = jobs.claim(60_100)
      expect(recovered?.id).toBe(job?.id)
      expect(recovered?.attempts).toBe(2)
      if (!recovered) throw new Error('Job missing')
      jobs.finish(recovered.id)
      jobs.enqueue('analyze', 'thread:one', {}, 100)
      expect(jobs.claim(90_000)).toBeNull()
    } finally {
      db.close()
    }
  })
})
