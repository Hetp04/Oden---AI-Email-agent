import Database from 'better-sqlite3'

export function openDatabase(path: string): Database.Database {
  const db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')
  const version = db.pragma('user_version', { simple: true })
  if (![0, 1, 2, 3, 4].includes(Number(version))) {
    db.close()
    throw new Error('Unsupported database version')
  }
  if (version === 0)
    db.transaction(() => {
      db.exec(`
      CREATE TABLE threads (id TEXT PRIMARY KEY, tracked INTEGER NOT NULL, payload BLOB NOT NULL);
      CREATE TABLE items (id TEXT PRIMARY KEY, thread_id TEXT REFERENCES threads(id), state TEXT NOT NULL, owner TEXT NOT NULL, follow_up_at TEXT, version INTEGER NOT NULL, payload BLOB NOT NULL);
      CREATE INDEX items_board ON items(state,owner,follow_up_at);
      CREATE TABLE suggestions (id TEXT PRIMARY KEY, status TEXT NOT NULL, payload BLOB NOT NULL);
      CREATE INDEX suggestions_pending ON suggestions(status);
      CREATE TABLE events (id TEXT PRIMARY KEY, item_id TEXT NOT NULL, at TEXT NOT NULL, undone INTEGER NOT NULL DEFAULT 0, payload BLOB NOT NULL);
      CREATE INDEX events_recent ON events(at DESC);
      CREATE TABLE drafts (item_id TEXT PRIMARY KEY REFERENCES items(id), revision INTEGER NOT NULL, payload BLOB NOT NULL);
      CREATE TABLE jobs (id TEXT PRIMARY KEY, type TEXT NOT NULL, dedup_key TEXT UNIQUE NOT NULL, payload BLOB NOT NULL, state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, run_after INTEGER NOT NULL, lease_until INTEGER, last_error_code TEXT);
      CREATE INDEX jobs_due ON jobs(state,run_after);
      CREATE TABLE notifications (trigger_key TEXT PRIMARY KEY, item_id TEXT REFERENCES items(id), delivered_at TEXT NOT NULL);
      CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      PRAGMA user_version = 1;
    `)
    })()
  if (Number(version) < 2)
    db.transaction(() => {
      db.exec(
        'CREATE INDEX threads_tracked ON threads(tracked,id); PRAGMA user_version = 2;',
      )
    })()
  if (Number(version) < 3)
    db.transaction(() => {
      db.exec(
        'CREATE TABLE messages (id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE, sent_at TEXT NOT NULL, payload BLOB NOT NULL); CREATE INDEX messages_thread_date ON messages(thread_id,sent_at,id); PRAGMA user_version = 3;',
      )
    })()
  if (Number(version) < 4)
    db.transaction(() => {
      db.exec(`CREATE TABLE applications(id TEXT PRIMARY KEY,stage TEXT NOT NULL,archived INTEGER NOT NULL,updated_at TEXT NOT NULL,payload BLOB NOT NULL);
      CREATE INDEX applications_board ON applications(archived,stage,updated_at);
      CREATE TABLE application_events(id TEXT PRIMARY KEY,undone INTEGER NOT NULL DEFAULT 0,payload BLOB NOT NULL);
      CREATE TABLE application_drafts(id TEXT PRIMARY KEY REFERENCES applications(id) ON DELETE CASCADE,payload BLOB NOT NULL);
      CREATE TABLE assistant_messages(id TEXT PRIMARY KEY,payload BLOB NOT NULL);
      PRAGMA user_version=4;`)
    })()
  return db
}
