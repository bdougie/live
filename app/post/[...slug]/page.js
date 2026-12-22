import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getPosts, postPath, excerpt } from '../../../lib/posts.mjs';

const getPost = cache(async (number) => {
  if (!/^[1-9]\d*$/.test(number)) notFound();
  const post = (await getPosts()).find((issue) => String(issue.number) === number);
  if (!post) notFound();
  return post;
});

export async function generateMetadata({ params }) {
  const post = await getPost((await params).slug[0]);
  return {
    title: post.title,
    description: excerpt(post),
    alternates: { canonical: postPath(post) },
  };
}

export default async function Article({ params }) {
  const post = await getPost((await params).slug[0]);
  return (
    <article>
      <Link href="/">← All posts</Link>
      <h1>{post.title}</h1>
      <div className="byline">
        @{post.user.login} ·{' '}
        <time dateTime={post.created_at}>{post.created_at.slice(0, 10)}</time>
      </div>
      <Markdown remarkPlugins={[remarkGfm]} skipHtml>
        {post.body || ''}
      </Markdown>
      <a className="discussion" id="comments" href={post.html_url}>
        Discuss on GitHub ({post.comments}) ↗
      </a>
    </article>
  );
}
