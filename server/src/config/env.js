require('dotenv').config({ quiet: true });

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.JWT_SECRET) {
  if (env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production.');
  }
  // Development/test fallback only. Never rely on this outside local development.
  env.JWT_SECRET = 'dev-only-insecure-secret-change-me';
  if (env.NODE_ENV !== 'test') {
    console.warn('[env] JWT_SECRET is not set. Using an insecure development fallback.');
  }
}

module.exports = env;
