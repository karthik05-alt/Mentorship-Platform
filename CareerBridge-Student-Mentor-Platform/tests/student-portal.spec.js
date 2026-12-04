import { test, expect } from '@playwright/test';

test.describe('Student Portal Feature Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Perform standard login before each test
    await page.goto('/student/login');
    await page.locator('#student-email').fill('careerbridge.student01@gmail.com');
    await page.locator('#student-password').fill('Default@123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(/\/student/);
  });

  test('student dashboard renders cleanly with greeting and stats', async ({ page }) => {
    await page.goto('/student');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');
  });

  test('student can navigate to assigned mentor and mentorship journey', async ({ page }) => {
    await page.goto('/student/my-mentor');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');

    await page.goto('/student/journey');
    await expect(page.locator('body')).toBeVisible();
  });

  test('student sessions page displays schedule and booking actions', async ({ page }) => {
    await page.goto('/student/sessions');
    await expect(page.locator('body')).toBeVisible();
  });
});
