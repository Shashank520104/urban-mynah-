import dotenv from 'dotenv';
import app from './app.js';
import { initDatabase } from './config/db.js';

dotenv.config();

const port = Number(process.env.PORT) || 5000;

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    console.error('FATAL: JWT_SECRET environment variable is required in production.');
    process.exit(1);
  }

  try {
    await initDatabase();
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

void startServer();
