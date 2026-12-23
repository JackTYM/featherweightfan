import { expect, test } from '@playwright/test';

test('Google button asks Neon Auth to return to the page the visitor wanted', async ({ page }) => {
  let body: Record<string, unknown> = {};
  await page.route('**/auth/sign-in/social', async (route) => {
    body = route.request().postDataJSON();
    await route.fulfill({ json: { redirect: false } });
  });
  await page.goto('/login?next=/wishlist');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  await expect.poll(() => body.callbackURL).toBe('https://localhost:3000/wishlist');
  expect(body).toMatchObject({ provider: 'google', errorCallbackURL: 'https://localhost:3000/login' });
});

test('a spent Google verifier is dropped from the URL and from next', async ({ page }) => {
  await page.goto('/collection?neon_auth_session_verifier=spent');
  await expect(page).toHaveURL('https://localhost:3000/login?next=/collection');
});

test('a failed Google sign-in is reported on the login page', async ({ page }) => {
  await page.goto('/login?error=account_not_linked');
  await expect(page.getByRole('alert')).toContainText('already has an account');
});
