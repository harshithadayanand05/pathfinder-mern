import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import CareerDomain from '../models/CareerDomain.js';
import AssessmentQuestion from '../models/AssessmentQuestion.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, '../../data');

function readJson(fileName) {
  return JSON.parse(readFileSync(path.join(dataDir, fileName), 'utf8'));
}

async function seed() {
  await connectDatabase(process.env.MONGODB_URI);

  // Domains: upsert by key, so running the seed again updates rather than duplicates
  const domains = readJson('domains.json');
  const domainResult = await CareerDomain.bulkWrite(
    Object.entries(domains).map(([key, domain]) => ({
      updateOne: {
        filter: { key },
        update: { $set: { key, ...domain } },
        upsert: true,
      },
    }))
  );

  // Questions: the JSON is the source of truth, so replace the collection each time
  const questions = readJson('questions.json');
  await AssessmentQuestion.deleteMany({});
  await AssessmentQuestion.insertMany([
    ...questions.interest_questions.map((q, order) => ({ kind: 'interest', order, ...q })),
    ...questions.tasks.map((t, order) => ({ kind: 'task', order, ...t })),
  ]);

  const domainCount = await CareerDomain.countDocuments();
  const questionCount = await AssessmentQuestion.countDocuments();

  // Only domains actually created or changed this run
  const written = domainResult.upsertedCount + domainResult.modifiedCount;

  console.log(`Domains in database: ${domainCount} (written this run: ${written})`);
  console.log(`Assessment questions in database: ${questionCount}`);

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});