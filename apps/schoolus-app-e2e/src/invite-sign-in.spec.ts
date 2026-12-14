import { expect, test } from '@playwright/test';

test('a valid invitation shows the preview and the shared signup form', async ({ page }) => {
  const title = 'Test School';
  await page.route(/\/invites\/accept_personal_invite(?:\?|$)/, (route) => route.abort());
  await page.route(/\/identitytoolkit\.googleapis\.com\//, (route) => route.abort());
  await page.route(/\/space\/join_info(?:\?|$)/, (route) =>
    route.fulfill({
      json: {
        spaceID: 'test-space',
        space: { title, type: 'company' },
        invite: { status: 'pending', to: { title: 'Test Invitee' } },
      },
    }),
  );

  await page.goto('/join/company?id=test-invite#pin=1234');
  const joinPage = page.locator('sneat-join-space-page');
  const signIn = joinPage.locator('sneat-sign-in');
  await expect(joinPage.locator('.preview')).toContainText(title);
  await expect(joinPage.locator('.preview')).toContainText('Test Invitee');
  await expect(signIn.getByRole('button', { name: 'Sign in with Google' })).toBeEnabled();
  await expect(signIn.getByRole('button', { name: 'Create account', exact: true })).toBeEnabled();
  await expect(signIn.getByLabel('Password')).toHaveAttribute('autocomplete', 'new-password');
  await expect(joinPage.getByRole('button', { name: `Join ${title}`, exact: true })).toHaveCount(0);

  await signIn.getByRole('button', { name: 'Back to sign in' }).click();
  await expect(signIn.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
  await expect(signIn.getByLabel('Password')).toHaveAttribute('autocomplete', 'current-password');
});
