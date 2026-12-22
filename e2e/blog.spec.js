const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  // Test the embed URLs and layout without contacting Twitch or loading its chat.
  await page.route('https://**/*', (route) =>
    route.fulfill({ contentType: 'text/html', body: '' }),
  );
});

test('homepage shows the headline and offline actions', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('bdougie.live');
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
  await expect(page.locator('iframe')).toHaveCount(0);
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

test('live view embeds chat and offers playback at the supported size', async ({
  page,
  isMobile,
}, testInfo) => {
  await page.goto(testInfo.config.metadata.live);
  await expect(page.getByRole('status')).toContainText(/^live/i);
  const chat = page.getByTitle('Twitch chat');
  await expect(chat).toBeVisible();
  await expect(chat).toHaveAttribute(
    'src',
    'https://www.twitch.tv/embed/bdougieyo/chat?parent=127.0.0.1',
  );
  const player = page.getByTitle('bdougieYO live on Twitch');
  if (isMobile) {
    await expect(player).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: /Watch live on Twitch/ }),
    ).toHaveAttribute('href', 'https://www.twitch.tv/bdougieyo');
    await page.setViewportSize({ width: 400, height: 844 });
  }
  await expect(player).toHaveAttribute(
    'src',
    'https://player.twitch.tv/?channel=bdougieyo&parent=127.0.0.1&muted=true',
  );
  await expect(player).toBeVisible();
  const videoBox = await player.boundingBox();
  const chatBox = await chat.boundingBox();
  expect(videoBox.width).toBeGreaterThanOrEqual(400);
  if (isMobile) expect(chatBox.y).toBeGreaterThanOrEqual(videoBox.y + videoBox.height);
  else expect(chatBox.x).toBeGreaterThanOrEqual(videoBox.x + videoBox.width);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true);
});
