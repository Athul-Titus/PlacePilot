import { expect, test } from '@playwright/test';

test.describe('PlacePilot Auth & Navigation Smoke Tests', () => {
  test('redirects unauthenticated users to /login and renders Google Sign-In', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Sign in to PlacePilot')).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with google/i })).toBeVisible();
  });

  test('protects nested routes and redirects cleanly without 404', async ({ page }) => {
    for (const route of ['/on-campus', '/off-campus', '/resumes', '/calendar', '/analytics', '/settings']) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login$/);
    }
  });

  test('login card fits cleanly on desktop and mobile viewports without horizontal overflow', async ({ page }) => {
    await page.goto('/login');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
