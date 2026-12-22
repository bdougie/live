import Studio from './studio';
import { getBroadcast } from '../lib/broadcast.mjs';
import { twitch, youtube, discord, tiktok, xProfile } from '../lib/twitch.mjs';
import Link from 'next/link';
import { connection } from 'next/server';
import { github, getPosts, postPath, excerpt } from '../lib/posts.mjs';

export default async function Home() {
  await connection();
  const posts = await getPosts().catch(() => null);
  const stream = { ...(await getBroadcast(posts)) };
  if (process.env.CHAT_PREVIEW_MESSAGES) {
    stream.preview = JSON.parse(process.env.CHAT_PREVIEW_MESSAGES);
  }
  return (
    <>
      <Studio stream={stream} room={process.env.NINJA_CHATTER_ROOM_ID} />
      <section id="work">
        <h2 className="label">Work Work</h2>
        {!posts && (
          <p>
            Posts are temporarily unavailable.{' '}
            <a href={github + '/issues?q=label%3Apublish'}>Read on GitHub ↗</a>
          </p>
        )}
        {posts?.length === 0 && <p>No published posts yet.</p>}
        {posts?.map((post) => (
          <Link className="entry" key={post.number} href={postPath(post)}>
            <time dateTime={post.created_at}>
              {new Date(post.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                timeZone: 'UTC',
              })}
            </time>
            <div>
              <h2>{post.title}</h2>
              <p>{excerpt(post)}</p>
            </div>
            <span aria-hidden="true">↗</span>
          </Link>
        ))}
      </section>
      <section id="about">
        <h2>Who is this bdougie?</h2>
        <p>
          I'm Brian Douglas. I build open source tools, write about GitHub Actions, and
          share what I'm working on live.
        </p>
        <div className="social">
          <a href={twitch}>Twitch ↗</a>
          <a href={youtube}>YouTube ↗</a>
          <a href={discord}>Discord ↗</a>
          <a href={github}>GitHub ↗</a>
          <a href={tiktok}>TikTok ↗</a>
          <a href={xProfile}>X ↗</a>
        </div>
      </section>
    </>
  );
}
