import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isLocalDbHost = ['127.0.0.1', 'localhost', '::1'].includes(
  String(env.db.host || '').toLowerCase()
);
const allowPublicKeyRetrieval = env.db.allowPublicKeyRetrieval || isLocalDbHost;

function resolveDbSslCa(caPath) {
  if (!caPath) return undefined;

  // Relative paths are resolved from backend/ (Render rootDir), with a fallback
  // to the repository root so local runs work regardless of CWD.
  const candidates = path.isAbsolute(caPath)
    ? [caPath]
    : [path.resolve(__dirname, '../..', caPath), path.resolve(__dirname, '../../..', caPath)];
  const found = candidates.find((candidate) => {
    try {
      return fs.statSync(candidate).isFile();
    } catch {
      return false;
    }
  });

  if (!found) {
    throw new Error(`DB_SSL_CA_PATH certificate file not found: ${caPath}`);
  }
  return fs.readFileSync(found);
}

const sslCa = resolveDbSslCa(env.db.sslCaPath);
const sslOptions = env.db.ssl
  ? {
      ssl: {
        rejectUnauthorized: env.db.sslRejectUnauthorized,
        ...(sslCa ? { ca: sslCa } : {}),
      },
    }
  : {};

const baseConnectionConfig = {
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  allowPublicKeyRetrieval,
  ...sslOptions,
};

export const pool = mysql.createPool({
  ...baseConnectionConfig,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: false,
});

export async function initializeDatabase() {
  const safeDbName = env.db.database.replace(/[^a-zA-Z0-9_]/g, '');
  if (!safeDbName) {
    throw new Error('Invalid DB_NAME configuration');
  }

  // Prefer the configured least-privilege application user connection; only use a
  // database-less bootstrap connection when the target database does not exist yet.
  let conn;
  let fromPool = false;
  try {
    conn = await pool.getConnection();
    fromPool = true;
  } catch {
    conn = await mysql.createConnection(baseConnectionConfig);
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.changeUser({ database: safeDbName });
  }

  try {
    const schemaPath = path.resolve(__dirname, '../db/schema.sql');
    const schemaSql = fs
      .readFileSync(schemaPath, 'utf8')
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    const statements = schemaSql
      .split(/;\s*\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      await conn.query(stmt);
    }

    // Safe additive column migrations if upgrading an existing database
    const ensureColumn = async (table, col, def) => {
      const [cols] = await conn.query(`SHOW COLUMNS FROM \`${table}\` LIKE ?`, [col]);
      if (cols.length === 0) {
        await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${col}\` ${def}`);
      }
    };
    await ensureColumn('resume_personal_info', 'leetcode', "VARCHAR(255) NOT NULL DEFAULT ''");
    await ensureColumn('resume_settings', 'active_optional_sections', 'JSON NULL');
    await ensureColumn('resume_settings', 'header_style', "VARCHAR(20) NOT NULL DEFAULT 'auto'");
    await ensureColumn('resume_settings', 'skills_style', "VARCHAR(20) NOT NULL DEFAULT 'auto'");
    await ensureColumn('resume_education', 'show_score', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn('resume_education', 'currently_pursuing', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn('resume_education', 'grading_scale', "VARCHAR(20) NOT NULL DEFAULT '10.0'");
    await ensureColumn('resume_projects', 'measurable_impact', 'TEXT NULL');
    await ensureColumn('resume_certifications', 'credential_id', "VARCHAR(120) NOT NULL DEFAULT ''");
    await ensureColumn('resume_experience', 'location', "VARCHAR(160) NOT NULL DEFAULT ''");
    await ensureColumn('resume_experience', 'currently_working', 'TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn('resume_experience', 'technologies_used', "VARCHAR(255) NOT NULL DEFAULT ''");
    await ensureColumn('resume_experience', 'is_hidden', 'TINYINT(1) NOT NULL DEFAULT 0');

    // Migrations are additive only: never drop tables or delete existing user data.
  } finally {
    if (fromPool) {
      conn.release();
    } else {
      await conn.end();
    }
  }
}

export async function testDatabaseConnection() {
  const [rows] = await pool.query('SELECT 1 AS ok');
  return rows[0]?.ok === 1;
}
