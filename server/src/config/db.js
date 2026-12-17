const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri) {
    throw new Error(
      'MONGO_URI is not set. Copy server/.env.example to server/.env and set MONGO_URI to a local or MongoDB Atlas connection string.'
    );
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = connectDB;
