const { app, request, registerUser, auth } = require('./helpers');

const sample = {
  title: 'API returns 500 on empty payload',
  description: 'Steps to reproduce...',
  type: 'Bug',
  priority: 'High',
  assignee: 'Priya',
  dueDate: '2030-01-15',
};

async function createIssue(token, body = sample) {
  return request(app).post('/api/issues').set(auth(token)).send(body);
}

describe('Issues API', () => {
  let token;
  beforeEach(async () => {
    ({ token } = await registerUser());
  });

  test('rejects unauthenticated access with 401', async () => {
    const res = await request(app).get('/api/issues');
    expect(res.status).toBe(401);
    expect((await request(app).post('/api/issues').send(sample)).status).toBe(401);
    expect((await request(app).get('/api/dashboard/stats')).status).toBe(401);
  });

  test('creates an issue with a readable sequential key', async () => {
    const res = await createIssue(token);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ key: 'DEV-1', title: sample.title, status: 'Open', priority: 'High', type: 'Bug' });
    expect(res.body.data.createdAt).toBeDefined();
    const second = await createIssue(token, { title: 'Second issue' });
    expect(second.body.data.key).toBe('DEV-2');
    expect(second.body.data.priority).toBe('Medium');
  });

  test('rejects invalid issue data with 400', async () => {
    const noTitle = await createIssue(token, { description: 'no title' });
    expect(noTitle.status).toBe(400);
    expect(noTitle.body.errors.some((e) => e.field === 'title')).toBe(true);

    const badEnum = await createIssue(token, { title: 'Valid title', priority: 'Urgent', type: 'Epic' });
    expect(badEnum.status).toBe(400);

    const badDate = await createIssue(token, { title: 'Valid title', dueDate: 'tomorrow-ish' });
    expect(badDate.status).toBe(400);
  });

  test('returns 400 for a malformed id and 404 for a missing issue', async () => {
    expect((await request(app).get('/api/issues/not-an-id').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/issues/507f1f77bcf86cd799439011').set(auth(token))).status).toBe(404);
  });

  test('lists, filters, searches and sorts issues', async () => {
    await createIssue(token, { title: 'Low task', priority: 'Low', type: 'Task' });
    await createIssue(token, { title: 'Critical outage', priority: 'Critical', type: 'Bug' });
    await createIssue(token, { title: 'Medium feature', priority: 'Medium', type: 'Feature' });

    const all = await request(app).get('/api/issues').set(auth(token));
    expect(all.body.count).toBe(3);

    const bugs = await request(app).get('/api/issues?type=Bug').set(auth(token));
    expect(bugs.body.data.map((i) => i.title)).toEqual(['Critical outage']);

    const search = await request(app).get('/api/issues?search=feature').set(auth(token));
    expect(search.body.count).toBe(1);

    const byPriority = await request(app).get('/api/issues?sort=priority').set(auth(token));
    expect(byPriority.body.data.map((i) => i.priority)).toEqual(['Critical', 'Medium', 'Low']);

    const badFilter = await request(app).get('/api/issues?status=Nope').set(auth(token));
    expect(badFilter.status).toBe(400);
  });

  test('updates an issue with PUT and status with PATCH', async () => {
    const { body } = await createIssue(token);
    const id = body.data._id;

    const put = await request(app).put(`/api/issues/${id}`).set(auth(token)).send({ title: 'Updated title', priority: 'Critical' });
    expect(put.status).toBe(200);
    expect(put.body.data).toMatchObject({ title: 'Updated title', priority: 'Critical', key: 'DEV-1' });

    const patch = await request(app).patch(`/api/issues/${id}/status`).set(auth(token)).send({ status: 'In Progress' });
    expect(patch.status).toBe(200);
    expect(patch.body.data.status).toBe('In Progress');

    const badStatus = await request(app).patch(`/api/issues/${id}/status`).set(auth(token)).send({ status: 'Done' });
    expect(badStatus.status).toBe(400);
  });

  test('deletes an issue', async () => {
    const { body } = await createIssue(token);
    const id = body.data._id;
    const del = await request(app).delete(`/api/issues/${id}`).set(auth(token));
    expect(del.status).toBe(200);
    expect((await request(app).get(`/api/issues/${id}`).set(auth(token))).status).toBe(404);
  });

  test("prevents a user from reading, updating or deleting another user's issue", async () => {
    const { body } = await createIssue(token);
    const id = body.data._id;
    const { token: other } = await registerUser();

    expect((await request(app).get(`/api/issues/${id}`).set(auth(other))).status).toBe(404);
    expect((await request(app).put(`/api/issues/${id}`).set(auth(other)).send({ title: 'Hijacked' })).status).toBe(404);
    expect((await request(app).patch(`/api/issues/${id}/status`).set(auth(other)).send({ status: 'Closed' })).status).toBe(404);
    expect((await request(app).delete(`/api/issues/${id}`).set(auth(other))).status).toBe(404);

    const list = await request(app).get('/api/issues').set(auth(other));
    expect(list.body.count).toBe(0);

    const original = await request(app).get(`/api/issues/${id}`).set(auth(token));
    expect(original.body.data.title).toBe(sample.title);
    expect(original.body.data.status).toBe('Open');
  });

  test('dashboard stats are computed from the user’s own records', async () => {
    const a = await createIssue(token, { title: 'One', priority: 'Critical' });
    await createIssue(token, { title: 'Two', priority: 'Low' });
    await request(app).patch(`/api/issues/${a.body.data._id}/status`).set(auth(token)).send({ status: 'Resolved' });
    const { token: other } = await registerUser();
    await createIssue(other, { title: 'Other user issue' });

    const res = await request(app).get('/api/dashboard/stats').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ total: 2, open: 1, resolved: 1, critical: 1, resolutionRate: 50 });
    expect(res.body.data.byStatus).toHaveLength(4);
  });
});
