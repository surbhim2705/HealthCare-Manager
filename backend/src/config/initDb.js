const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

async function runSqlFile(connection, filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  await connection.query(sql);
}

async function initDatabase({ silent = false } = {}) {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'healthcare_manager';

  let conn;
  try {
    conn = await mysql.createConnection({
      host,
      port,
      user,
      password,
      multipleStatements: true,
    });

    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    const seedPath = path.resolve(__dirname, '../../../database/seed.sql');

    // Safely execute schema (all CREATE TABLE IF NOT EXISTS)
    let schemaSql = fs.readFileSync(schemaPath, 'utf8');
    if (database !== 'healthcare_manager') {
      schemaSql = schemaSql.replace(/healthcare_manager/g, `\`${database.replace(/`/g, '')}\``);
    }
    await conn.query(schemaSql);

    // Seed original 59 food items & 14-slot schedule (INSERT IGNORE preserves existing data)
    let seedSql = fs.readFileSync(seedPath, 'utf8');
    if (database !== 'healthcare_manager') {
      seedSql = seedSql.replace(/healthcare_manager/g, `\`${database.replace(/`/g, '')}\``);
    }
    await conn.query(seedSql);

    if (!silent) {
      console.log(`✅ MySQL database "${database}" initialized and seeded with original 59 food items & 14-slot schedule.`);
    }
    return { ok: true, database };
  } catch (err) {
    if (!silent) {
      console.error('❌ Database initialization failed:', err.message);
    }
    throw err;
  } finally {
    if (conn) await conn.end();
  }
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { initDatabase, runSqlFile };
