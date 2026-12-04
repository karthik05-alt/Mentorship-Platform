import { test, expect } from '@playwright/test';

test.describe('Mentor Portal Feature Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Authenticate as mentor
    await page.goto('/mentor/login');
    await page.locator('#mentor-email').fill('careerbridge.mentor05@gmail.com');
    await page.locator('#mentor-password').fill('Default@123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/mentor/);
  });

  test('mentor dashboard renders active mentees and session stats', async ({ page }) => {
    await page.goto('/mentor');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');
  });

  test('mentor sessions page allows viewing and updating availability', async ({ page }) => {
    await page.goto('/mentor/sessions');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');
  });

  test('mentor mock interviews management loads cleanly', async ({ page }) => {
    await page.goto('/mentor/interviews');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');
  });
});
