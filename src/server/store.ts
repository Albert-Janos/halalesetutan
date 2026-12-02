export interface RequestStore {
  rate(key: string, now: number): Promise<number>
  reserve(key: string, now: number): Promise<boolean>
  finish(key: string, expires: number): Promise<void>
  release(key: string): Promise<void>
}

export const pendingWindow = 24 * 60 * 60
export const duplicateWindow = 15 * 60
const rateWindow = 10 * 60

interface BoundStatement {
  first<T>(): Promise<T | null>
  run(): Promise<unknown>
}
export interface QuoteDatabase {
  prepare(sql: string): { bind(...values: (string | number)[]): BoundStatement }
}

export function d1Store(db: QuoteDatabase): RequestStore {
  return {
    async rate(key, now) {
      await db.prepare('DELETE FROM quote_gate WHERE expires <= ?').bind(now).run()
      const row = await db.prepare(`INSERT INTO quote_gate (key, expires, count) VALUES (?, ?, 1)
        ON CONFLICT(key) DO UPDATE SET count = quote_gate.count + 1 RETURNING count`)
        .bind(key, now + rateWindow).first<{ count: number }>()
      if (!row) throw new Error('Rate counter missing')
      return row.count
    },
    async reserve(key, now) {
      return !!await db.prepare(`INSERT INTO quote_gate (key, expires, count) VALUES (?, ?, 1)
        ON CONFLICT(key) DO UPDATE SET expires = excluded.expires WHERE quote_gate.expires <= ? RETURNING key`)
        .bind(key, now + pendingWindow, now).first()
    },
    async finish(key, expires) {
      await db.prepare('UPDATE quote_gate SET expires = ? WHERE key = ?').bind(expires, key).run()
    },
    async release(key) {
      await db.prepare('DELETE FROM quote_gate WHERE key = ?').bind(key).run()
    },
  }
}
