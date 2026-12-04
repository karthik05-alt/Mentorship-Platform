import { test, expect } from '@playwright/test';

test('website loads and renders main content', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/.+/);
  await expect(page.locator('body')).toBeVisible();
});
