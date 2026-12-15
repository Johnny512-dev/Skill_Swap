const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load .env from server directory first, then fall back to workspace root .env
const serverEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
} else if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

const authMode = (process.env.DB_AUTH_MODE || 'windows').toLowerCase();
const sql = authMode === 'windows' ? require('mssql/msnodesqlv8') : require('mssql');

let poolPromise = null;

/**
 * Builds the mssql connection configuration based on DB_AUTH_MODE.
 * Supports Windows Integrated Authentication (msnodesqlv8 + ODBC) and
 * SQL Server Authentication (tedious + DB_USER/DB_PASSWORD).
 */
function buildDbConfig(databaseOverride) {
  const serverRaw = process.env.DB_SERVER || 'localhost';
  const database = databaseOverride || process.env.DB_DATABASE || 'SkillSwapDB';
  const encrypt = process.env.DB_ENCRYPT === 'true';
  const trustServerCertificate = process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false';

  if (authMode === 'windows') {
    const odbcDriver = process.env.DB_ODBC_DRIVER || 'ODBC Driver 17 for SQL Server';
    const connectionString = [
      `Driver={${odbcDriver}}`,
      `Server=${serverRaw}`,
      `Database=${database}`,
      'Trusted_Connection=yes',
      `Encrypt=${encrypt ? 'yes' : 'no'}`,
      `TrustServerCertificate=${trustServerCertificate ? 'yes' : 'no'}`
    ].join(';');

    return {
      connectionString,
      pool: {
        max: 15,
        min: 0,
        idleTimeoutMillis: 30000
      }
    };
  }

  // SQL Authentication via tedious: support optional named instance syntax (host\INSTANCE)
  let serverHost = serverRaw;
  let instanceName;
  if (serverRaw.includes('\\')) {
    const [hostPart, instancePart] = serverRaw.split('\\');
    serverHost = hostPart || 'localhost';
    instanceName = instancePart;
  }

  const config = {
    server: serverHost,
    database,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
      encrypt,
      trustServerCertificate
    },
    pool: {
      max: 15,
      min: 0,
      idleTimeoutMillis: 30000
    }
  };

  if (instanceName) {
    config.options.instanceName = instanceName;
  } else {
    config.port = Number(process.env.DB_PORT) || 1433;
  }

  return config;
}

/**
 * Returns a shared, connected mssql ConnectionPool instance.
 */
async function getPool() {
  if (!poolPromise) {
    const config = buildDbConfig();
    const pool = new sql.ConnectionPool(config);
    poolPromise = pool.connect().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

/**
 * Opens a one-off ConnectionPool targeting a specific database (e.g., master during setup).
 */
async function createPoolForDatabase(databaseName) {
  const config = buildDbConfig(databaseName);
  const pool = new sql.ConnectionPool(config);
  return pool.connect();
}

/**
 * Closes the shared ConnectionPool cleanly during shutdown.
 */
async function closePool() {
  if (poolPromise) {
    const pool = await poolPromise;
    await pool.close();
    poolPromise = null;
  }
}

module.exports = {
  sql,
  authMode,
  getPool,
  createPoolForDatabase,
  closePool
};
