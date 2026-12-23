import { expect } from '@playwright/test';
import { test } from '#test_helpers/e2e-fixture.ts';
import { gotoReady } from '#test_helpers/layout.ts';

test('redirects /password to the forgot-password page', async ({ page }) => {
  await gotoReady(page, '/password');
  await expect(page).toHaveURL(/\/password\/forgot/);
  await expect(page.getByText('Forgot Password')).toBeVisible();
});

test('rejects a reset password shorter than 12 characters', async ({
  page
}) => {
  let resetCalled = false;
  await page.route('**/api/mail/reset/confirm', async (route) => {
    resetCalled = true;
    await route.fulfill({ body: '', status: 200 });
  });
  await gotoReady(page, '/password/reset?token=abc');

  await page.getByLabel('New Password').fill('elevenchars');
  await page.getByLabel('Confirm Password').fill('elevenchars');
  await page.getByRole('button', { name: 'Reset Password' }).click();

  await expect(
    page.getByText('Password must be at least 12 characters long.')
  ).toBeVisible();
  expect(resetCalled).toBe(false);
});
