'use client';
export default function ErrorPage({ reset }) {
  return (
    <section>
      <h1>Posts are unavailable</h1>
      <p>We couldn't load posts from GitHub.</p>
      <button onClick={reset}>Try again</button>{' '}
      <a href="https://github.com/bdougie/live/issues?q=label%3Apublish">
        Read on GitHub ↗
      </a>
    </section>
  );
}
