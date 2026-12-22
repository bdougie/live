import { Feed } from 'feed';
import { getPosts, site, postPath, excerpt } from '../../../lib/posts.mjs';

export async function GET(request, { params }) {
  const { format } = await params;
  if (!['rss', 'atom', 'json'].includes(format))
    return new Response(null, { status: 404 });
  const posts = await getPosts();
  const feed = new Feed({
    title: 'bdougie.live',
    id: site,
    link: site,
    copyright: 'Brian Douglas',
    updated: new Date(Math.max(0, ...posts.map((post) => Date.parse(post.updated_at)))),
  });
  for (const post of posts) {
    feed.addItem({
      id: post.html_url,
      title: post.title,
      link: site + postPath(post),
      date: new Date(post.created_at),
      description: excerpt(post),
      author: [{ name: post.user.login }],
    });
  }
  const [type, body] =
    format === 'rss'
      ? ['application/rss+xml', feed.rss2()]
      : format === 'atom'
        ? ['application/atom+xml', feed.atom1()]
        : ['application/feed+json', feed.json1()];
  return new Response(body, { headers: { 'Content-Type': type + '; charset=utf-8' } });
}
