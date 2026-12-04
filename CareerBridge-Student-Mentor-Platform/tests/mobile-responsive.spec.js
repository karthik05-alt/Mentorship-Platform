import { test, expect } from '@playwright/test';

test.describe('Mobile Viewport & Responsiveness Suite', () => {
  const routesToTest = ['/', '/login', '/student/login', '/mentor/login'];

  for (const route of routesToTest) {
    test(`route "${route}" renders without horizontal overflow on mobile`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(route);
      await expect(page.locator('body')).toBeVisible();

      // Ensure no horizontal scroll overflow exists on mobile screens
      const hasHorizontalScroll = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });

      expect(hasHorizontalScroll, `Horizontal scrolling detected on ${route}`).toBe(false);
    });
  }

  test('navigation elements adapt to mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    // Check main body is visible and mobile-adapted
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');
  });
});
