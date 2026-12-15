const app = require('./app');
const { getPool, closePool, authMode } = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

let server = null;

async function startServer() {
  try {
    await getPool();
    console.log(`✔ Connected to Microsoft SQL Server (${authMode} authentication)`);

    server = app.listen(PORT, () => {
      console.log(`✔ SkillSwap API server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('✖ Failed to start SkillSwap server:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down SkillSwap server...`);
  if (server) {
    server.close(async () => {
      await closePool().catch(() => {});
      process.exit(0);
    });
  } else {
    await closePool().catch(() => {});
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
