const { defineConfig } = require('@playwright/test');

const offline = 'http://127.0.0.1:3170';
const live = 'http://127.0.0.1:3171';

module.exports = defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: offline, trace: 'retain-on-failure' },
  webServer: [offline, live].map((url) => ({
    command: 'node e2e/server.mjs',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    url,
    env: {
      PORT: new URL(url).port,
      STREAM_STATE: url === live ? 'live' : 'offline',
      NINJA_CHATTER_ROOM_ID: 'test-room',
      TWITCH_CLIENT_ID: '',
      TWITCH_CLIENT_SECRET: '',
    },
  })),
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  metadata: { live },
});
