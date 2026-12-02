import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

try {
  const schemaUrl = new URL('../db/schema.sql', import.meta.url);
  const schema = await readFile(fileURLToPath(schemaUrl), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const existing = await client.query('SELECT 1 FROM schema_migrations WHERE version = $1', ['001_initial_schema']);
    if (existing.rowCount) {
      console.log('Initial schema is already applied.');
    } else {
      await client.query('BEGIN');
      await client.query(schema);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', ['001_initial_schema']);
      await client.query('COMMIT');
      console.log('Initial schema applied.');
    }
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error('Could not apply database schema:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
