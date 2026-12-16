import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pulsemap';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

async function startServer() {
  await connectDatabase(MONGODB_URI);
  console.log(`[DB] Connected to ${MONGODB_URI}`);

  const app = createApp({ corsOrigin: CORS_ORIGIN });
  app.listen(PORT, () => {
    console.log(`[API] PulseMap backend listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Startup Error]', err.message);
  process.exit(1);
});
