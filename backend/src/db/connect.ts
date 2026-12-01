import mongoose from 'mongoose';

/**
 * Connects Mongoose to MongoDB (research R9, constitution V).
 * - sanitizeFilter: query operators such as `$ne` inside filter values are neutralized, a second
 *   guard against NoSQL injection after request validation.
 * - strictQuery: filter fields that are not in the schema are ignored.
 */
export async function connectDb(uri: string): Promise<void> {
  mongoose.set('sanitizeFilter', true);
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
