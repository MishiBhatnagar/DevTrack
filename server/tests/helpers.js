const request = require('supertest');
const app = require('../src/app');

let n = 0;

async function registerUser(overrides = {}) {
  n += 1;
  const payload = { name: 'Test User', email: `user${n}_${Date.now()}@test.dev`, password: 'secret123', ...overrides };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, token: res.body?.data?.token, user: res.body?.data?.user, payload };
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { app, request, registerUser, auth };
