/**
 * Database Setup Runner
 * Executes schema.sql, views.sql, procedures.sql, and seed.sql against
 * the configured Microsoft SQL Server instance by splitting on T-SQL GO batches.
 */
const fs = require('fs');
const path = require('path');
const { createPoolForDatabase } = require('../config/db');

function splitSqlBatches(sqlText) {
  return sqlText
    .split(/^\s*GO\s*$/gim)
    .map((batch) => batch.trim())
    .filter((batch) => batch.length > 0);
}

async function runScript(pool, fileName) {
  const filePath = path.join(__dirname, fileName);
  const rawSql = fs.readFileSync(filePath, 'utf8');
  const batches = splitSqlBatches(rawSql);

  console.log(`\n▶ Running ${fileName} (${batches.length} batches)...`);
  for (let i = 0; i < batches.length; i++) {
    await pool.request().batch(batches[i]);
  }
  console.log(`✔ Completed ${fileName}`);
}

async function main() {
  let masterPool = null;
  let dbPool = null;

  try {
    if ((process.env.DB_DATABASE || 'SkillSwapDB') !== 'SkillSwapDB') throw new Error('Database scripts target SkillSwapDB. Set DB_DATABASE=SkillSwapDB before setup; custom databases require manually adapted scripts.');
    console.log('Connecting to SQL Server master database...');
    masterPool = await createPoolForDatabase('master');

    if (process.argv.includes('--upgrade')) {
      dbPool = await createPoolForDatabase(process.env.DB_DATABASE || 'SkillSwapDB');
      await runScript(dbPool, 'procedures.sql');
      console.log('Stored procedures upgraded without resetting tables.');
      return;
    }
    if (process.env.NODE_ENV === 'production' && !process.argv.includes('--no-seed')) throw new Error('Production setup requires --no-seed to avoid known demo passwords.');
    // Run schema.sql starting from master (it creates SkillSwapDB if missing and switches to it)
    if (!process.argv.includes('--reset')) {
      const existing = await masterPool.request().query("SELECT DB_ID(N'SkillSwapDB') AS id");
      if (existing.recordset[0].id != null) throw new Error('Database already exists. Back it up first; use --reset only to intentionally erase it. For upgrades run procedures.sql in the existing database.');
    }
    await runScript(masterPool, 'schema.sql');
    await masterPool.close();
    masterPool = null;

    // Run views, procedures, and seed directly against SkillSwapDB
    const dbName = process.env.DB_DATABASE || 'SkillSwapDB';
    dbPool = await createPoolForDatabase(dbName);
    await runScript(dbPool, 'views.sql');
    await runScript(dbPool, 'procedures.sql');
    if (!process.argv.includes('--no-seed')) await runScript(dbPool, 'seed.sql');

    const summary = await dbPool.request().query('SELECT * FROM dbo.vw_DashboardStatistics');
    console.log('\n🎉 SkillSwapDB setup complete! Platform statistics:');
    console.table(summary.recordset);
  } catch (err) {
    console.error('\n✖ Database setup failed:', err.message);
    if (err.precedingErrors) {
      err.precedingErrors.forEach((pe) => console.error('  SQL detail:', pe.message));
    }
    process.exitCode = 1;
  } finally {
    if (masterPool) await masterPool.close();
    if (dbPool) await dbPool.close();
  }
}

main();
