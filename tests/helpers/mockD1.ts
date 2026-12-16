import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, SQLInputValue } from 'node:sqlite';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'migrations');

export function createTestD1Database(): D1Database {
  const sqlite = new DatabaseSync(':memory:');
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    sqlite.exec(sql);
  }

  const createStatement = (query: string, boundArgs: SQLInputValue[] = []): D1PreparedStatement => {
    const stmt: D1PreparedStatement = {
      bind(...values: unknown[]) {
        const sanitized = values.map((v) => {
          if (v === undefined) {
            throw new Error('D1 binding não aceita undefined (use null).');
          }
          return v as SQLInputValue;
        });
        return createStatement(query, sanitized);
      },

      async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
        const prepared = sqlite.prepare(query);
        const row = prepared.get(...boundArgs) as Record<string, unknown> | undefined;
        if (!row) return null;
        const plain = { ...row };
        if (colName) {
          return (plain[colName] as T) ?? null;
        }
        return plain as T;
      },

      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const prepared = sqlite.prepare(query);
        const rows = prepared.all(...boundArgs) as Array<Record<string, unknown>>;
        return {
          success: true,
          meta: {
            duration: 0,
            size_after: 0,
            rows_read: rows.length,
            rows_written: 0,
            last_row_id: 0,
            changed_db: false,
            changes: 0,
          },
          results: rows.map((r) => ({ ...r }) as T),
        };
      },

      async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const prepared = sqlite.prepare(query);
        const info = prepared.run(...boundArgs);
        return {
          success: true,
          meta: {
            duration: 0,
            size_after: 0,
            rows_read: 0,
            rows_written: Number(info.changes),
            last_row_id: Number(info.lastInsertRowid),
            changed_db: Number(info.changes) > 0,
            changes: Number(info.changes),
          },
          results: [],
        };
      },

      async raw<T = unknown[]>(): Promise<T[]> {
        const prepared = sqlite.prepare(query);
        const rows = prepared.all(...boundArgs) as Array<Record<string, unknown>>;
        return rows.map((r) => Object.values(r) as T);
      },
    };

    return stmt;
  };

  const d1: Partial<D1Database> = {
    prepare(query: string) {
      return createStatement(query, []);
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      const results: D1Result<T>[] = [];
      for (const s of statements) {
        results.push(await s.run<T>());
      }
      return results;
    },
    async exec(query: string): Promise<D1ExecResult> {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
  };

  return d1 as D1Database;
}
