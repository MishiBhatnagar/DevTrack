const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

(async () => {
  try {
    await connectDB(env.MONGO_URI);
    console.log('[db] MongoDB connected');
    app.listen(env.PORT, () => console.log(`[server] DevTrack API listening on http://localhost:${env.PORT}`));
  } catch (err) {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  }
})();
