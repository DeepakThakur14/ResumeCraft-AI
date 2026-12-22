import { createApp } from './app.js';
import { env } from './config/env.js';
import { initializeDatabase } from './config/db.js';

async function startServer() {
  try {
    await initializeDatabase();
    console.log(`MySQL connected & schema verified (${env.db.database})`);
  } catch (err) {
    console.warn(
      `[Warning] Could not initialize MySQL on startup (${err.message}). ` +
        'Ensure MySQL is running and DB_USER/DB_PASSWORD are set in backend/.env.'
    );
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`ResumeCraft AI backend running on http://localhost:${env.port}`);
  });
}

startServer();
