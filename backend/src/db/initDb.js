import { initializeDatabase } from '../config/db.js';

initializeDatabase()
  .then(() => {
    console.log('MySQL database and tables initialized successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Failed to initialize MySQL database:', err.message);
    process.exit(1);
  });
