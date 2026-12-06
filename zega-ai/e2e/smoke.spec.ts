import { test, expect } from '@playwright/test';

test('about page renders without backend', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByRole('heading', { name: /About Zega-AI/i })).toBeVisible();
});

test('preferences renders language options', async ({ page }) => {
  await page.goto('/preferences');
  await expect(page.getByText('English', { exact: true })).toBeVisible();
});

test('Phase 2 pages render cleanly and Travel Buddy opens', async ({ page }) => {
  const routes: [string, RegExp][] = [
    ['/hotels', /Hotels, lodges & resorts/i],
    ['/gebeta', /Gebeta/i],
    ['/essentials', /Tourist essentials/i],
    ['/new', /What's new/i],
    ['/search', /Search Zega/i],
    ['/portal', /Sign in to use the owner portal/i]
  ];
  for (const [path, heading] of routes) {
    await page.goto(path);
    await expect(page.getByText(heading).first()).toBeVisible();
  }
  await page.getByRole('button', { name: 'Travel Buddy' }).click();
  await expect(page.getByText('Zega Travel Buddy')).toBeVisible();
});
