import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const schoolName = String(process.env.SEED_SCHOOL_NAME || '').trim();
const schoolSlug = String(process.env.SEED_SCHOOL_SLUG || '').trim().toLowerCase();
const adminName = String(process.env.SEED_ADMIN_NAME || '').trim();
const adminEmail = String(process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
const adminPassword = String(process.env.SEED_ADMIN_PASSWORD || '');

if (!schoolName || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(schoolSlug) || !adminName || !adminEmail.includes('@') || adminPassword.length < 12) {
  console.error('Set SEED_SCHOOL_NAME, SEED_SCHOOL_SLUG, SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and a SEED_ADMIN_PASSWORD of at least 12 characters.');
  process.exitCode = 1;
} else {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const schoolResult = await client.query(
      `INSERT INTO schools (id, slug, name) VALUES (gen_random_uuid(), $1, $2)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      [schoolSlug, schoolName],
    );
    const schoolId = schoolResult.rows[0].id;
    const exists = await client.query('SELECT 1 FROM users WHERE school_id = $1 AND lower(email) = $2', [schoolId, adminEmail]);
    if (exists.rowCount) throw new Error('An account with this email already exists for that school.');
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await client.query(
      `INSERT INTO users (id, school_id, email, password_hash, role, full_name)
       VALUES (gen_random_uuid(), $1, $2, $3, 'admin', $4)`,
      [schoolId, adminEmail, passwordHash, adminName],
    );
    await client.query('COMMIT');
    console.log(`Administrator account created for school “${schoolSlug}”.`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Could not create the initial administrator:', error.message);
    process.exitCode = 1;
  } finally {
    client.release();
  }
}

await pool.end();
