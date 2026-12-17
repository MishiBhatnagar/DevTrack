const { app, request, registerUser, auth } = require('./helpers');

describe('Auth API', () => {
  test('registers a user and returns a token without the password', async () => {
    const { res } = await registerUser({ email: 'alice@test.dev' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe('alice@test.dev');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('rejects duplicate email with 409', async () => {
    await registerUser({ email: 'dup@test.dev' });
    const { res } = await registerUser({ email: 'dup@test.dev' });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('rejects invalid registration data with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(1);
  });

  test('logs in with valid credentials', async () => {
    await registerUser({ email: 'bob@test.dev', password: 'secret123' });
    const res = await request(app).post('/api/auth/login').send({ email: 'bob@test.dev', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
  });

  test('rejects wrong password with 401', async () => {
    await registerUser({ email: 'carol@test.dev', password: 'secret123' });
    const res = await request(app).post('/api/auth/login').send({ email: 'carol@test.dev', password: 'wrongpass' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  test('rejects unknown email with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ghost@test.dev', password: 'whatever1' });
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me returns the current user with a valid token', async () => {
    const { token } = await registerUser({ email: 'me@test.dev' });
    const res = await request(app).get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('me@test.dev');
  });

  test('GET /api/auth/me rejects missing and invalid tokens', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth('garbage.token.value'))).status).toBe(401);
  });

  test('health endpoint responds', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
  });
});
