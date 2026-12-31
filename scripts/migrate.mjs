import { readFile } from 'node:fs/promises';
import { loadEnvFile } from 'node:process';
import { database } from '../lib/db.mjs';

try { loadEnvFile(); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const sql = database();
try {
  await sql.unsafe(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  console.log('SIVREN database schema ready.');
} finally {
  await sql.end();
}
