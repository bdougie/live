import { channel } from './twitch.mjs';

const empty = { upcoming: [], replays: [] };

// Keep the app token in server memory only. Share refreshes between concurrent visits.
export function createBroadcastReader({
  clientId,
  secret,
  request = fetch,
  now = Date.now,
}) {
  let token,
    expires = 0,
    broadcaster,
    result,
    refreshAt = 0,
    pending;
  async function credentials() {
    if (token && now() < expires) return token;
    const response = await request('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: secret,
        grant_type: 'client_credentials',
      }),
    });
    if (!response.ok) throw new Error('Twitch authentication failed');
    const data = await response.json();
    expires = now() + (data.expires_in - 60) * 1000;
    token = data.access_token;
    return token;
  }

  async function api(path) {
    const accessToken = await credentials();
    const response = await request('https://api.twitch.tv/helix/' + path, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
      headers: {
        'Client-Id': clientId,
        Authorization: 'Bearer ' + accessToken,
      },
    });
    if (response.status === 401) token = null;
    if (!response.ok) throw new Error('Twitch API returned ' + response.status);
    return (await response.json()).data;
  }

  async function read() {
    if (!broadcaster) broadcaster = (await api('users?login=' + channel))[0].id;
    const [streams, schedule, videos] = await Promise.all([
      api('streams?user_id=' + broadcaster),
      api('schedule?broadcaster_id=' + broadcaster + '&first=10').catch(() => null),
      api('videos?user_id=' + broadcaster + '&type=archive&first=4').catch(() => []),
    ]);
    const live = streams[0];
    const vacation = schedule?.vacation;
    const upcoming = (schedule?.segments || [])
      .filter((event) => {
        const start = Date.parse(event.start_time);
        return (
          start > now() &&
          !event.canceled_until &&
          !(
            vacation &&
            start >= Date.parse(vacation.start_time) &&
            start < Date.parse(vacation.end_time)
          )
        );
      })
      .slice(0, 2)
      .map((event) => ({ title: event.title || 'Live coding', start: event.start_time }));
    const replays = videos
      .filter((video) => (!live || video.stream_id !== live.id) && /^\d+$/.test(video.id))
      .slice(0, 3)
      .map(({ title, id, duration }) => ({ title, id, duration }));
    return {
      status: live ? 'live' : 'offline',
      title: live?.title,
      viewers: live?.viewer_count,
      upcoming,
      replays,
    };
  }

  return async (posts) => {
    if (!clientId || !secret) {
      const post = posts?.find(
        (issue) =>
          issue.state === 'open' &&
          issue.labels.some((label) => label.name.toLowerCase() === 'on-air'),
      );
      return {
        ...empty,
        status: post ? 'live' : posts ? 'offline' : 'unknown',
        title: post?.title,
      };
    }
    if (result && now() < refreshAt) return result;
    pending ??= read()
      .catch(() => ({ ...empty, status: 'unknown' }))
      .then((data) => {
        result = data;
        refreshAt = now() + 45000;
        pending = null;
        return data;
      });
    return pending;
  };
}

export const getBroadcast = createBroadcastReader({
  clientId: process.env.TWITCH_CLIENT_ID,
  secret: process.env.TWITCH_CLIENT_SECRET,
});
