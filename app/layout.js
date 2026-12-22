import { twitch } from '../lib/twitch.mjs';
import Link from 'next/link';
import { github, site } from '../lib/posts.mjs';
import './style.css';

export const metadata = {
  metadataBase: new URL(site),
  title: { default: 'bdougie.live', template: '%s · bdougie.live' },
  description: 'Brian Douglas writes about open source, GitHub Actions and coding live.',
  alternates: { types: { 'application/rss+xml': '/feed.rss' } },
};

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <header>
          <Link className="brand" href="/">
            bdougie<span>.live</span>
          </Link>
          <nav aria-label="Sections">
            <Link href="/#live">Live &amp; chat</Link>
            <Link href="/#schedule">Schedule</Link>
            <Link href="/#work">Work Work</Link>
            <Link href="/#about">About</Link>
          </nav>
          <a className="follow" href={twitch}>
            Follow on Twitch ↗
          </a>
        </header>
        <main>{children}</main>
        <footer>
          <a href="https://b.dougie.dev/">b.dougie.dev ↗</a>
          <a href="/feed.rss">RSS feed</a>
          <a href={github + '/issues?q=label%3Apublish'}>
            Published with GitHub Issues ↗
          </a>
        </footer>
      </body>
    </html>
  );
}
