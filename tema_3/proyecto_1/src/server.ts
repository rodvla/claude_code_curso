import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase, runMigrations } from './db/index.js';

// loadConfig throws ConfigError if production is missing required vars —
// fail fast at startup, not on the first request.
const config = loadConfig();

// Open the database and apply schema migrations before serving any request.
// Migrations are idempotent (CREATE TABLE IF NOT EXISTS), so this is safe to
// run on every startup.
const db = openDatabase(config.dbPath);
runMigrations(db);

const app = createApp({ nodeEnv: config.nodeEnv, db, jwtSecret: config.jwtSecret });

app.listen(config.port, config.host, () => {
  // eslint-disable-next-line no-console
  console.log(`Snap server listening on http://${config.host}:${config.port}`);
});
