/*
 * Seeds a demo user and ~12 realistic issues.
 * Safe to re-run: it only touches the demo user and that user's own issues.
 * It never deletes other users or their data.
 *
 *   npm run seed            (from repo root or server/)
 */
const mongoose = require('mongoose');
const env = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const Issue = require('../models/Issue');

const DEMO_USER = { name: 'Demo Developer', email: 'demo@devtrack.local', password: 'Demo@1234' };

const daysFromNow = (d) => new Date(Date.now() + d * 24 * 60 * 60 * 1000);

const ISSUES = [
  { title: 'POST /api/orders returns 500 when cart contains discontinued item', type: 'Bug', priority: 'Critical', status: 'Open', assignee: 'Priya Sharma', dueDate: daysFromNow(1), description: 'Order service throws an unhandled TypeError when a product referenced in the cart has been soft-deleted. Should return 422 with a clear message.' },
  { title: 'JWT refresh token not invalidated after password reset', type: 'Bug', priority: 'Critical', status: 'In Progress', assignee: 'Arjun Mehta', dueDate: daysFromNow(2), description: 'Existing refresh tokens remain valid after a user resets their password, allowing old sessions to persist. Rotate token version on reset.' },
  { title: 'Slow query on issues list: missing compound index on (projectId, createdAt)', type: 'Task', priority: 'High', status: 'Resolved', assignee: 'Rahul Verma', dueDate: daysFromNow(-3), description: 'p95 latency is 1.8s on the issues endpoint. explain() shows COLLSCAN. Add compound index and verify with production-like data volume.' },
  { title: 'Kubernetes pods CrashLoopBackOff after ConfigMap update', type: 'Bug', priority: 'High', status: 'In Progress', assignee: 'Neha Kapoor', dueDate: daysFromNow(1), description: 'api-gateway deployment fails readiness probe after the latest ConfigMap rollout; env var REDIS_URL renamed without updating the deployment manifest.' },
  { title: 'Dashboard sidebar overlaps content on tablets (768px–1024px)', type: 'Bug', priority: 'Medium', status: 'Open', assignee: 'Sara Khan', dueDate: daysFromNow(5), description: 'Fixed sidebar does not collapse at tablet breakpoints. Add responsive drawer behaviour and test on iPad portrait.' },
  { title: 'Reduce Docker image size for Node API from 1.2GB', type: 'Task', priority: 'Medium', status: 'Open', assignee: 'Arjun Mehta', dueDate: daysFromNow(10), description: 'Switch to multi-stage build with node:20-alpine, prune devDependencies and add .dockerignore.' },
  { title: 'CI pipeline: run Jest tests in parallel and cache node_modules', type: 'Feature', priority: 'Medium', status: 'Resolved', assignee: 'Rahul Verma', dueDate: daysFromNow(-1), description: 'Pipeline currently takes 14 minutes. Enable test sharding and dependency caching in the GitHub Actions workflow.' },
  { title: 'Login form allows submission with empty password field', type: 'Bug', priority: 'Low', status: 'Closed', assignee: 'Sara Khan', dueDate: daysFromNow(-7), description: 'Client-side validation missing; server correctly rejects but UX shows generic error.' },
  { title: 'Add rate limiting to authentication endpoints', type: 'Feature', priority: 'High', status: 'Open', assignee: 'Neha Kapoor', dueDate: daysFromNow(7), description: 'Protect /auth/login and /auth/register against brute-force attempts (e.g. 10 requests/min per IP).' },
  { title: 'MongoDB connection pool exhausted under load test', type: 'Bug', priority: 'Critical', status: 'Resolved', assignee: 'Priya Sharma', dueDate: daysFromNow(-2), description: 'At 500 RPS the API exhausts the default pool of 100 connections. Tune maxPoolSize and fix leaked cursors in the export job.' },
  { title: 'Helm chart: parameterize resource limits per environment', type: 'Task', priority: 'Low', status: 'Open', assignee: '', dueDate: daysFromNow(14), description: 'Move CPU/memory requests and limits into values-staging.yaml and values-prod.yaml.' },
  { title: 'Flaky e2e test: checkout flow times out on CI runners', type: 'Bug', priority: 'Medium', status: 'In Progress', assignee: 'Rahul Verma', dueDate: daysFromNow(3), description: 'Playwright checkout spec fails ~20% of runs due to hardcoded waits. Replace with explicit network idle waits.' },
];

async function seed() {
  await connectDB(env.MONGO_URI);

  let user = await User.findOne({ email: DEMO_USER.email });
  if (!user) {
    user = await User.create(DEMO_USER);
    console.log(`[seed] Created demo user ${DEMO_USER.email}`);
  } else {
    console.log(`[seed] Demo user ${DEMO_USER.email} already exists; refreshing their demo issues`);
  }

  // Only the demo user's own issues are replaced.
  const { deletedCount } = await Issue.deleteMany({ owner: user._id });
  if (deletedCount) console.log(`[seed] Removed ${deletedCount} previous demo issues`);

  const docs = ISSUES.map((issue, i) => ({ ...issue, key: `DEV-${i + 1}`, number: i + 1, owner: user._id }));
  await Issue.create(docs);
  await User.updateOne({ _id: user._id }, { $set: { issueCounter: docs.length } });

  console.log(`[seed] Inserted ${docs.length} issues`);
  console.log(`[seed] Log in with  ${DEMO_USER.email} / ${DEMO_USER.password}`);
}

seed()
  .catch((err) => {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
