import { getPosts, site, postPath } from '../lib/posts.mjs';
import { connection } from 'next/server';
export default async function sitemap() {
  await connection();
  return [
    { url: site },
    ...(await getPosts()).map((post) => ({
      url: site + postPath(post),
      lastModified: post.updated_at,
    })),
  ];
}
