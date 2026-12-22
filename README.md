# bdougie.live

A Next.js App Router blog backed by [public GitHub issues](https://github.com/bdougie/live/issues?q=is%3Aissue%20label%3Apublish).

## Local development

Use Node.js 22 and npm. No credentials or environment variables are required.

```sh
nvm use
npm ci
npm run dev
```

Open http://localhost:3000. Run `npm test` for unit tests and
`npm run build && npm start` for a production preview.

## Browser tests

Install Playwright's Chromium browser once, then build the app and run the suite.

```sh
npx playwright install --only-shell chromium
npm run build
npm run test:e2e
```

Playwright runs the production build at desktop and mobile widths. It starts
isolated offline and live servers on ports 3170 and 3171. GitHub issues and
chat messages use fixtures, so the tests need no credentials or live stream.
Rebuild after changing the app. To inspect a failed run, open its trace with
`npx playwright show-trace path/to/trace.zip`.

## Publishing

Add the `publish` label to an issue in `bdougie/live`. Both open and closed
issues qualify. Pull requests are excluded. Remove the label to unlist the
post. Issues remain public on GitHub. The server revalidates the list after
five minutes, so updates may take another request to appear.

The issue title and Markdown body become the post. Raw HTML is skipped.
Discussion takes place on GitHub. Existing `/post/NUMBER/slug` links resolve
by number even after the title changes.

Feeds are available at `/feed.rss`, `/feed.atom`, and `/feed.json`.
The sitemap is at `/sitemap.xml`.

## Live status

The channel is `bdougieYO`. Choose one way to control the homepage.

- **Manual** is the default. Add `on-air` to an open issue that already has
  `publish`. Its title becomes the stream title. Remove `on-air` when you
  finish. Only the newest matching issue is used. Allow for the five-minute
  GitHub cache and the next homepage refresh.
- **Automatic** takes precedence when both `TWITCH_CLIENT_ID` and
  `TWITCH_CLIENT_SECRET` are set. Use a [Twitch developer application](https://dev.twitch.tv/console/apps)
  and set both values in the server environment (or locally in `.env.local`).
  Restart after changes. Never prefix the secret with `NEXT_PUBLIC_`.
  The server uses [Twitch app access tokens](https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/#client-credentials-grant-flow)
  to read live status, viewer count, schedule, and archived broadcasts.
  An unavailable status is shown separately from offline.

The page checks for changes every minute while visible. Schedule times use
Pacific time. Offline visitors see replay and community links. When the site is live, it shows links
to Twitch, YouTube, TikTok and the X profile together. It does not check which
other destinations are broadcasting. The viewer count is Twitch-only.

## Combined live chat

Viewers read the latest 100 messages received since opening the page and reply
on the original platforms. Without a room, the page directs viewers to the
platforms. To preview the layout with four sample messages, run `npm run build`
and then the following command. Open http://127.0.0.1:3172.

```sh
PORT=3172 STREAM_STATE=live TWITCH_CLIENT_ID= TWITCH_CLIENT_SECRET= NINJA_CHATTER_ROOM_ID= node e2e/server.mjs
```

To connect real messages, use a dedicated public room for this stream.

1. Create a [Ninja Chatter room](https://ninjachatter.com/dashboard.html)
   and enable **Allow View-Only Mode** in Room Settings. Set
   `NINJA_CHATTER_ROOM_ID` in `.env.local` or Vercel and restart or redeploy.
   The room ID is public. Never put an API key or session secret in this field.
2. In the room's **Audience Room** settings, enable the audience connection
   and save. In [Social Stream Ninja](https://socialstream.ninja/docs/download.html),
   open **Audience Room → Connect a room**. Review and approve the pairing
   code in Ninja Chatter. Set **Publish these sources** to
   `youtube, twitch, tiktok, twitter, x` and save the connection options.
   This filters by platform. Only open chats intended for public display.
3. Keep the extension's pinned background tab open. Open the
   [Twitch chat popout](https://www.twitch.tv/popout/bdougieyo/chat), pop out
   YouTube and X broadcast chats, and keep TikTok LIVE chat visible.
   See the [source instructions](https://socialstream.ninja/docs/supported-sites.html).
4. To test while offline, run the preview command above with the public room
   ID after `NINJA_CHATTER_ROOM_ID=` instead of leaving it empty. Wait for
   **Connected**, send a plain text message in your Twitch popout and check
   the author, text and Twitch badge on the local page. This uses real chat
   with a simulated live status. Repeat for other sources when available.

The site handles room deletion events, but source moderation actions may
not reach the relay. Messages missed during a disconnect may be lost.

## Deployment on Vercel

The [live project on Vercel](https://vercel.com/brian-douglas-projects-339a7e90/live)
serves [bdougie.live](https://bdougie.live). Review the Vercel preview on
each pull request before merging into `main`. Use the Next.js preset and
the repository's `npm run build` script. Pages fetch public GitHub issues
at request time.

For automatic stream status, set `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET`
in the project's Production environment and redeploy. Configure Preview
separately if you need automatic switching there.

For a fork, change the repository and site in `lib/posts.mjs`, the channel
links in `lib/twitch.mjs`, and the branding in `app/`. Keep the source
repository public.
