import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to server/.env');
  }
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
}