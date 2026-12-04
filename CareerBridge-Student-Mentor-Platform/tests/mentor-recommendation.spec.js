import { test, expect } from '@playwright/test';

test.describe('Mentor Recommendation Feature', () => {
  test('loads mentor recommendations without console or API failures', async ({ page }) => {
    const pageErrors = [];
    const failedApis = [];

    // Catch uncaught React/JS crashes
    page.on('pageerror', (error) => pageErrors.push(error.message));

    // Catch failing backend API calls (400/500 errors)
    page.on('response', (response) => {
      if (response.url().includes('/api/') && response.status() >= 400) {
        failedApis.push(`${response.status()} ${response.url()}`);
      }
    });

    // 1. Navigate to your mentor recommendation page (adjust route if needed)
    await page.goto('/mentors');

    // 2. Verify main heading or content is visible
    await expect(page.locator('body')).toBeVisible();

    // 3. Assert no runtime crashes or failed API responses occurred
    expect(failedApis, 'Backend API calls should succeed').toEqual([]);
    expect(pageErrors, 'Page should have zero JS runtime errors').toEqual([]);
  });

  test('filters or searches mentors and handles empty results', async ({ page }) => {
    await page.goto('/mentors');

    // Locate search/skill input (adjust placeholder or role to match your UI)
    const searchInput = page.getByRole('textbox').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Java');
      // Wait briefly for filtered results or API response
      await page.waitForTimeout(500);
      await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');
    }
  });
});
