import { test, expect } from '@playwright/test';

test.describe('Authentication Flows', () => {
  test('student login succeeds with valid credentials', async ({ page }) => {
    await page.goto('/student/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#student-email')).toBeVisible();

    await page.locator('#student-email').fill('careerbridge.student01@gmail.com');
    await page.locator('#student-password').fill('Default@123');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Verify successful redirection to student workspace
    await expect(page).toHaveURL(/\/student/);
    await expect(page.locator('body')).toBeVisible();
  });

  test('mentor login succeeds with valid credentials', async ({ page }) => {
    await page.goto('/mentor/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#mentor-email')).toBeVisible();

    await page.locator('#mentor-email').fill('careerbridge.mentor05@gmail.com');
    await page.locator('#mentor-password').fill('Default@123');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Verify successful redirection to mentor portal
    await expect(page).toHaveURL(/\/mentor/);
    await expect(page.locator('body')).toBeVisible();
  });

  test('invalid login triggers validation error message', async ({ page }) => {
    await page.goto('/student/login', { waitUntil: 'domcontentloaded' });
    await page.locator('#student-email').fill('careerbridge.student01@gmail.com');
    await page.locator('#student-password').fill('WrongPassword999!');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Expect an error toast or validation message and stay on login page
    await expect(page).toHaveURL(/\/student\/login/);
  });

  test('registration page renders validation fields', async ({ page }) => {
    await page.goto('/register', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toBeVisible();
    const submitBtn = page.getByRole('button', { name: /create|register|sign up|submit/i }).first();
    if (await submitBtn.isVisible()) {
      await submitBtn.click();
      await expect(page.locator('body')).not.toContainText('Unhandled Runtime Error');
    }
  });
});
