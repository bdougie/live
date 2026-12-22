import test from 'node:test';
import assert from 'node:assert/strict';
import { createBroadcastReader } from '../lib/broadcast.mjs';

test('manual mode follows the on-air label only on open published posts', async () => {
  const read = createBroadcastReader({});
  const post = { title: 'Building live', state: 'open', labels: [{ name: 'on-air' }] };
  assert.equal((await read([])).status, 'offline');
  assert.equal((await read([post])).title, post.title);
  assert.equal((await read([{ ...post, state: 'closed' }])).status, 'offline');
  assert.equal((await read(null)).status, 'unknown');
});

test('automatic mode refreshes, removes canceled events and excludes the current recording', async () => {
  let time = 0,
    calls = 0;
  const request = async (url, options) => {
    if (url.includes('/token')) {
      calls++;
      return Response.json({ access_token: 'test', expires_in: 3600 });
    }
    assert.equal(options.headers.Authorization, 'Bearer test');
    const endpoint = new URL(url).pathname.split('/').pop();
    const data = {
      users: [{ id: '1' }],
      streams: time === 0 ? [{ id: '2', title: 'Stream', viewer_count: 0 }] : [],
      schedule: {
        segments: [
          { start_time: '2030-01-01', title: 'Future' },
          { start_time: '2030-01-02', canceled_until: '2030-01-03' },
        ],
      },
      videos: [
        { id: '23', stream_id: '2' },
        { id: '12', stream_id: '1' },
      ],
    };
    return Response.json({ data: data[endpoint] });
  };
  const read = createBroadcastReader({
    clientId: 'id',
    secret: 'secret',
    request,
    now: () => time,
  });
  const [live, duplicate] = await Promise.all([read(), read()]);
  assert.equal(live.status, 'live');
  assert.equal(live, duplicate);
  assert.equal(live.viewers, 0);
  assert.equal(live.upcoming.length, 1);
  assert.equal(live.replays.length, 1);
  time = 60000;
  assert.equal((await read()).status, 'offline');
  assert.equal(calls, 1);
});
test('a Twitch outage does not misreport offline', async () => {
  const read = createBroadcastReader({
    clientId: 'id',
    secret: 'secret',
    request: async () => new Response(null, { status: 503 }),
  });
  assert.equal((await read()).status, 'unknown');
});
