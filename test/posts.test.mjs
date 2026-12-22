import test from 'node:test';
import assert from 'node:assert/strict';
import { getPosts, postPath, excerpt } from '../lib/posts.mjs';

const post = { number: 96, title: 'CI & GitHub Actions!', labels: [{ name: 'publish' }] };

test('only published issues appear, including closed issues and later pages', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, 'https://api.github.com');
    assert.equal(url.pathname, '/repos/bdougie/live/issues');
    assert.equal(url.searchParams.get('labels'), 'publish');
    assert.equal(url.searchParams.get('state'), 'all');
    assert.equal(new Headers(options.headers).has('authorization'), false);
    if (url.searchParams.get('page') === '1')
      return Response.json(
        [
          post,
          { ...post, number: 95, labels: [] },
          { ...post, number: 94, pull_request: {} },
        ],
        { headers: { link: '<https://api.github.com/next>; rel="next"' } },
      );
    return Response.json([
      { ...post, number: 89, state: 'closed', labels: [{ name: 'Publish' }] },
    ]);
  });
  assert.deepEqual(
    (await getPosts()).map((issue) => issue.number),
    [96, 89],
  );
  assert.equal(mock.mock.callCount(), 2);
});

test('API failures do not look like an empty blog', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }));
  await assert.rejects(getPosts(), /403/);
});

test('preserves original post URLs', () => {
  assert.equal(postPath(post), '/post/96/ci-and-github-actions');
});

test('excerpts omit image markup and preserve link text', () => {
  assert.equal(
    excerpt({
      body: '![screen](https://example.org) **hello** [world](https://example.org)',
    }),
    'hello world',
  );
  assert.equal(excerpt({ body: null }), '');
});

test('long excerpts stop at a word boundary', () => {
  assert.equal(excerpt({ body: 'hello '.repeat(40) }), 'hello '.repeat(27).trim() + '…');
});
