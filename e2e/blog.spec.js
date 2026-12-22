const { test, expect } = require('@playwright/test');

test('homepage shows the headline and offline actions', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('bdougie.live');
  await expect(page.getByRole('link', { name: /YouTube archive/ })).toHaveAttribute(
    'href',
    'https://www.youtube.com/@bdougie/streams',
  );
  await expect(page.locator('#about').getByText('YouTube ↗')).toHaveAttribute(
    'href',
    'https://www.youtube.com/@bdougie',
  );
  const footer = page.getByRole('contentinfo');
  const personalSite = footer.getByRole('link', { name: /b\.dougie\.dev/ });
  await expect(personalSite).toBeVisible();
  await expect(personalSite).toHaveAttribute('href', 'https://b.dougie.dev/');
  expect(await footer.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(
    'Keeping it 100 on the internet.',
  );
  await expect(page.getByRole('status')).toContainText(/offline/i);
  await expect(page.getByRole('link', { name: /Watch replays/ })).toHaveAttribute(
    'href',
    'https://www.twitch.tv/bdougieyo/videos',
  );
  await expect(page.locator('#live .platforms, [role=log], iframe')).toHaveCount(0);
  await page.getByRole('link', { name: 'Schedule', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Up next' })).toBeInViewport();
});

test('a published issue opens as Markdown and links to its discussion', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('Unpublished draft')).toHaveCount(0);
  await page.getByRole('link', { name: /Build a workflow/ }).click();
  await expect(page).toHaveURL('/post/42/build-a-workflow');
  await expect(page.locator('article strong')).toHaveText('reusable');
  await expect(page.getByRole('link', { name: /Discuss on GitHub/ })).toHaveAttribute(
    'href',
    'https://github.com/bdougie/live/issues/42',
  );
  await page.getByRole('link', { name: /All posts/ }).click();
  await expect(page).toHaveURL('/');
});

test('an unpublished issue returns 404 even via a direct URL', async ({ page }) => {
  const response = await page.goto('/post/43/unpublished-draft');
  expect(response.status()).toBe(404);
  await expect(page.getByText('Unpublished draft')).toHaveCount(0);
});

test('live links and combined chat', async ({ page }, testInfo) => {
  let relay;
  await page.routeWebSocket('wss://api.ninjachatter.com/stream/test-room', (socket) => {
    relay = socket;
  });
  await page.goto(testInfo.config.metadata.live);
  await expect(page.getByRole('status')).toContainText(/^live/i);
  await expect(page.locator('iframe')).toHaveCount(0);
  const links = page.locator('#live');
  for (const [name, href] of [
    ['Twitch', 'https://www.twitch.tv/bdougieyo'],
    ['YouTube', 'https://www.youtube.com/@bdougie/live'],
    ['TikTok', 'https://www.tiktok.com/@bdougieyo/live'],
    ['X profile', 'https://x.com/bdougieyo'],
  ]) {
    await expect(links.getByRole('link', { name, exact: true })).toHaveAttribute(
      'href',
      href,
    );
  }
  await expect(page.getByText('Connected', { exact: true })).toBeVisible();
  const log = page.getByRole('log');
  const send = (source) =>
    relay.send(
      JSON.stringify({
        id: source,
        type: 'chat',
        user: { name: 'Alex' },
        payload: { source, text: '<b>Hello</b>' },
      }),
    );
  relay.send('invalid');
  for (const source of ['twitch', 'youtube', 'tiktok', 'twitter', 'twitter', 'other'])
    send(source);
  await expect(log.locator('span')).toHaveText(['Twitch', 'YouTube', 'TikTok', 'X']);
  await expect(log.getByText('<b>Hello</b>')).toHaveCount(4);
  relay.send(JSON.stringify({ type: 'delete', payload: { target_id: 'youtube' } }));
  await expect(log.locator('span')).toHaveText(['Twitch', 'TikTok', 'X']);
  await relay.close();
  await expect(page.getByText('Reconnecting…')).toBeVisible();
  await expect(page.getByText('Connected', { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);
});
