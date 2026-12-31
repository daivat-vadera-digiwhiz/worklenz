#!/usr/bin/env node
'use strict';

// Loads the base schema into an empty database without psql, then applies
// pending migrations. Safe to run on every deploy: existing data is kept.
require('dotenv').config();

const { Client } = require('pg');
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SQL_DIR = path.join(__dirname, '..', 'database', 'sql');

// Same order as database/00_init.sh.
const BASE_SQL_FILES = [
  '0_extensions.sql',
  '1_tables.sql',
  'indexes.sql',
  '4_functions.sql',
  'triggers.sql',
  '3_views.sql',
  '2_dml.sql',
  '5_database_user.sql',
];

async function loadBaseSchema(client) {
  const { rows } = await client.query("SELECT to_regclass('public.users') IS NOT NULL AS initialized");
  if (rows[0].initialized) {
    console.log('Base schema already present, skipping.');
    return;
  }

  // One transaction, so a failed run leaves the database empty and can be retried.
  await client.query('BEGIN');
  try {
    for (const file of BASE_SQL_FILES) {
      console.log(`Loading ${file}`);
      await client.query(fs.readFileSync(path.join(SQL_DIR, file), 'utf8'));
    }
    // compose-migrate.js only migrates databases that carry this marker or a migration history.
    await client.query(`
      CREATE TABLE public.worklenz_compose_fresh_install (id boolean PRIMARY KEY DEFAULT true CHECK (id));
      INSERT INTO public.worklenz_compose_fresh_install DEFAULT VALUES;
    `);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

async function main() {
  const env = process.env;
  const client = new Client({
    user: env.MIGRATION_DB_USER || env.DB_USER,
    password: env.MIGRATION_DB_PASSWORD || env.DB_PASSWORD,
    host: env.MIGRATION_DB_HOST || env.DB_HOST,
    port: Number(env.MIGRATION_DB_PORT || env.DB_PORT || 5432),
    database: env.MIGRATION_DB_NAME || env.DB_NAME,
  });
  await client.connect();
  try {
    await loadBaseSchema(client);
  } finally {
    await client.end();
  }

  const result = spawnSync(process.execPath, [path.join(__dirname, 'compose-migrate.js')], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Migrations failed (${result.signal || result.status}).`);
}

main().catch(error => {
  console.error('Database initialization failed:', error.message);
  process.exitCode = 1;
});
