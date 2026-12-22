import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import next from 'next';

// Give each server its own Next fetch cache so fixture data never reaches npm start.
const dir = mkdtempSync(resolve('.playwright-'));
process.once('SIGTERM', () => process.exit(0));
process.once('SIGINT', () => process.exit(0));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
cpSync('.next', resolve(dir, '.next'), {
  recursive: true,
  filter: (path) => !['.next/cache', '.next/dev'].includes(path),
});
symlinkSync(resolve('public'), resolve(dir, 'public'), 'dir');
cpSync('next.config.js', resolve(dir, 'next.config.js'));

const labels = [{ name: 'publish' }];
if (process.env.STREAM_STATE === 'live') labels.push({ name: 'on-air' });
if (process.env.STREAM_STATE === 'live' && !process.env.NINJA_CHATTER_ROOM_ID) {
  process.env.CHAT_PREVIEW_MESSAGES = JSON.stringify(
    [
      ['twitch', 'dev_amy', 'Hey Brian 👋'],
      ['youtube', 'gitfan', 'Just in time for GitHub Actions!'],
      ['tiktok', 'octo_dev', 'Can we reuse this workflow across repos?'],
      ['twitter', 'codewithsam', 'Would love to see a demo.'],
    ].map(([source, name, text], i) => ({
      id: String(i),
      type: 'chat',
      user: { name },
      payload: { source, text },
    })),
  );
}
const issue = {
  number: 42,
  title: 'Build a workflow',
  state: 'open',
  labels,
  body: 'A **reusable** workflow.',
  user: { login: 'bdougie' },
  comments: 3,
  created_at: '2025-05-01T12:00:00Z',
  updated_at: '2025-05-02T12:00:00Z',
  html_url: 'https://github.com/bdougie/live/issues/42',
};

// GitHub requests originate in server components, outside Playwright's page routes.
globalThis.fetch = async (input) => {
  const url = new URL(input.url ?? input);
  if (
    url.origin !== 'https://api.github.com' ||
    url.pathname !== '/repos/bdougie/live/issues'
  ) {
    throw new Error('Unexpected upstream request to ' + url.origin);
  }
  return Response.json([
    issue,
    { ...issue, number: 43, title: 'Unpublished draft', labels: [] },
  ]);
};

const app = next({ dev: false, dir });
await app.prepare();
createServer(app.getRequestHandler()).listen(Number(process.env.PORT), '127.0.0.1');
