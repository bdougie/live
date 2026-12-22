'use client';
import { useEffect, useState } from 'react';
import Chat from './chat';
import { useRouter } from 'next/navigation';
import { twitch, platforms, youtube, discord } from '../lib/twitch.mjs';

function Broadcast({ stream, room }) {
  const [shared, setShared] = useState('');
  async function share() {
    try {
      const url = window.location.origin + '/#live';
      if (navigator.share) await navigator.share({ title: stream.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared('Link copied');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setShared('Copy the page URL');
    }
  }
  return (
    <div className="broadcast">
      <div className="destinations">
        <img src="/studio.svg" width="210" height="151" alt="" />
        <div className="caption">
          <h2>{stream.title || 'Live with bdougieYO'}</h2>
          <button onClick={share}>{shared || 'Share ↗'}</button>
        </div>
        <p>Watch and join the chat on your platform.</p>
        <div className="platforms">
          {platforms.map(({ name, href }) => (
            <a
              key={name}
              data-platform={name}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {name === 'X' ? 'X profile' : name} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
      <Chat key={room} room={room} preview={stream.preview} />
    </div>
  );
}

export default function Studio({ stream, room }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) router.refresh();
    };
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router]);
  const live = stream.status === 'live';
  return (
    <>
      <section id="live" className={live ? 'onAir' : ''}>
        <div className="intro">
          <div>
            <div className="status" role="status">
              <i />
              {live
                ? 'Live now'
                : stream.status === 'offline'
                  ? 'Offline'
                  : 'Status unavailable'}{' '}
              {stream.viewers != null && ' · ' + stream.viewers + ' watching on Twitch'}
            </div>
            <h1>
              Keeping it <em>100</em> <br />
              on the internet.
            </h1>
            {!live && (
              <>
                <p>
                  {stream.status === 'offline' ? 'The stream is offline. ' : ''}Catch up
                  on past streams or join the conversation on Discord.
                </p>
                <div className="actions">
                  <a className="primary" href={twitch + '/videos'}>
                    ▶ &nbsp;Watch replays
                  </a>
                  <a href={discord}>Join Discord ↗</a>
                </div>
              </>
            )}
          </div>
          {!live && <img src="/studio.svg" width="320" height="230" alt="" />}
        </div>
        {live && <Broadcast stream={stream} room={room} />}
      </section>
      <section id="schedule">
        <h2 className="label">Schedule &amp; past streams</h2>
        <div className="listings">
          <div>
            <h3>Up next</h3>
            {stream.upcoming.map((event) => (
              <a className="slot" key={event.start} href={twitch + '/schedule'}>
                <time dateTime={event.start}>
                  {new Date(event.start).toLocaleString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZone: 'America/Los_Angeles',
                    timeZoneName: 'short',
                  })}
                </time>
                {event.title}
              </a>
            ))}
            {!stream.upcoming.length && (
              <p>Check Twitch for the next live coding session.</p>
            )}
            <a href={twitch + '/schedule'}>Twitch schedule ↗</a>
          </div>
          <div>
            <h3>Past streams</h3>
            {stream.replays.map((video) => (
              <a
                key={video.id}
                className="slot"
                href={'https://www.twitch.tv/videos/' + video.id}
              >
                <small>▶ {video.duration}</small>
                {video.title}
              </a>
            ))}
            {!stream.replays.length && (
              <p>Browse recordings and open source walkthroughs.</p>
            )}
            <a href={youtube + '/streams'}>YouTube archive ↗</a>
          </div>
        </div>
      </section>
    </>
  );
}
