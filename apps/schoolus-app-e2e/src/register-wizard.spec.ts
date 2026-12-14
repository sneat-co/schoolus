import { test, expect } from '@playwright/test';

/**
 * The registration journey up to the commit point, walked as a visitor walks
 * it: form, country, then the summary they sign in underneath.
 *
 * Stops before school creation. The sign-in and signup submissions use
 * synthetic credentials and intercepted Firebase responses, so the browser
 * remains unauthenticated throughout the walk.
 *
 * NOTE: like smoke.spec.ts, this file is currently run by NO workflow —
 * frontend-ci.yml runs lint/test/build, and prod-smoke.yml names only
 * prod-smoke.spec.ts. Run it locally with
 * `pnpm exec playwright test --config apps/schoolus-app-e2e/playwright.config.ts`.
 */

const SCHOOL = 'E2E Walk Test School';
const SLUG = 'e2e-walk-test-school';

// The wizard's navigation buttons carry .continue / .back / .skip. Matching on
// their label instead is not workable: ion-button renders its text with the
// template's surrounding whitespace, and "Back to site" in every page header
// makes "Back" ambiguous.

test('start → country → sign-in carries the draft and summarises it exactly once', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  // Keep the built app's Firebase callbacks in the loop with local responses.
  // Block every other request to the auth API, including any mail action.
  await page.route(/\/identitytoolkit\.googleapis\.com\//, (route) => route.abort());
  const emailSignIn = /\/identitytoolkit\.googleapis\.com\/v1\/accounts:signInWithPassword\?/;
  let finishSignIn!: () => void;
  const requestPending = new Promise<void>((resolve) => {
    finishSignIn = resolve;
  });
  await page.route(emailSignIn, async (route) => {
    await requestPending;
    await route.fulfill({ status: 400, json: { error: { code: 400, message: 'INVALID_PASSWORD' } } });
  });
  await page.route(/\/v1\/accounts:signUp\?/, (route) =>
    route.fulfill({ status: 400, json: { error: { code: 400, message: 'EMAIL_EXISTS' } } }),
  );

  // ── Step 1: the form, with no mention of an account ────────────────────────
  await page.goto('/register/start');
  await expect(page.locator('schoolus-register-start-page')).toBeAttached();
  await expect(page.locator('schoolus-register-start-page')).toContainText('Step 1 of 3');

  // The country selector has its own step now and must not be on this one.
  await expect(page.locator('sneat-country-input')).toHaveCount(0);

  await page.locator('ion-input[label="School name"] input').fill(SCHOOL);
  // The public address autofills from the name.
  await expect(page.locator('ion-input[label="Public web address"] input')).toHaveValue(SLUG);

  await page.locator('schoolus-register-start-page ion-button.continue').click();

  // ── Step 2: country, alone ────────────────────────────────────────────────
  await page.waitForURL(/\/register\/country/, { timeout: 20_000 });
  const countryPage = page.locator('schoolus-register-country-page');
  await expect(countryPage).toContainText('Step 2 of 3');
  // It names the school it is asking about, so the step is never orphaned.
  await expect(countryPage).toContainText(SCHOOL);
  await expect(countryPage.locator('sneat-country-input')).toBeAttached();

  // Back is not a discard: step 1 still holds everything typed.
  await page.locator('schoolus-register-country-page ion-button.back').click();
  await page.waitForURL(/\/register\/start/, { timeout: 20_000 });
  await expect(page.locator('ion-input[label="School name"] input')).toHaveValue(SCHOOL);
  await expect(page.locator('ion-input[label="Public web address"] input')).toHaveValue(SLUG);

  // Forward again, and this time choose a country.
  await page.locator('schoolus-register-start-page ion-button.continue').click();
  await page.waitForURL(/\/register\/country/, { timeout: 20_000 });

  // The selector lists every country inline until it is filtered; filtering
  // is how a visitor actually uses it.
  await page.locator('sneat-country-input ion-input[placeholder="filter"] input').fill('Irel');
  await page.locator('sneat-country-input ion-item').filter({ hasText: 'Ireland' }).click();

  await page.locator('schoolus-register-country-page ion-button.continue').click();

  // ── Step 3: one summary, sign-in underneath ───────────────────────────────
  await page.waitForURL(/\/register\/sign-in/, { timeout: 20_000 });
  const signInPage = page.locator('schoolus-register-sign-in-page');

  // THE assertion this walk exists for: the draft is summarised ONCE.
  const summary = page.locator('.summary');
  await expect(summary).toHaveCount(1);
  await expect(summary).toContainText(SCHOOL);
  await expect(summary).toContainText(SLUG);
  // The country chosen on step 2 survived into the summary.
  await expect(summary).toContainText('IE');

  // Signup-at-submit: the form filled without an account, and sign-in is
  // asked for only now.
  const signIn = signInPage.locator('sneat-sign-in');
  await expect(signIn.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  await expect(signIn.getByRole('button', { name: 'Sign in & continue' })).toBeEnabled();

  await page.setViewportSize({ width: 390, height: 844 });
  await signIn.getByLabel('Email address').fill('visitor@example.test');
  await signIn.getByLabel('Password').fill('test-password');
  const edit = signInPage.getByRole('button', { name: 'Edit details' });
  const countryEdit = signInPage.getByRole('button', { name: 'Change country' });
  try {
    await Promise.all([
      page.waitForRequest(emailSignIn),
      signIn.getByRole('button', { name: 'Sign in & continue' }).click(),
    ]);
    await expect(edit).toBeDisabled();
    await expect(countryEdit).toBeDisabled();
    const attemptedPath = await page.evaluate(() => new Promise<string>((resolve) => {
      window.addEventListener('popstate', () => resolve(location.pathname), { once: true });
      window.history.back();
    }));
    expect(attemptedPath).toBe('/register/country');
    await expect(page).toHaveURL(/\/register\/sign-in$/);
    await expect(summary).toContainText(SCHOOL);
  } finally {
    finishSignIn();
  }
  await expect(signIn.getByRole('alert')).toHaveText('Check your email and password and try again.');
  await expect(edit).toBeEnabled();
  await expect(countryEdit).toBeEnabled();
  await signIn.getByRole('button', { name: "I'm new here — create an account" }).click();
  await expect(signIn.getByLabel('Password')).toHaveAttribute('autocomplete', 'new-password');
  await expect(signIn.getByLabel('Email address')).toHaveValue('visitor@example.test');
  await signIn.getByLabel('Password').fill('test-password');
  await signIn.getByRole('button', { name: 'Create account & continue' }).click();
  await expect(signIn.getByRole('alert')).toHaveText(
    'Sign in or reset your password if you already have an account.',
  );
  await expect(signInPage.getByRole('button', { name: `Create ${SCHOOL}`, exact: true })).toHaveCount(0);

  await page.goBack();
  await expect(page).toHaveURL(/\/register\/country$/);
  await expect(countryPage).toContainText(SCHOOL);
  await countryPage.locator('ion-button.continue').click();
  await expect(page).toHaveURL(/\/register\/sign-in$/);

  await page.reload();
  await expect(summary).toContainText(SCHOOL);
  await expect(summary).toContainText('IE');
  await expect(signIn.getByRole('button', { name: 'Sign in & continue' })).toBeEnabled();

  // Nothing on the page presents this school a second time as something else:
  // an anonymous visitor has no schools to caution about, so there is no aside.
  await expect(page.locator('.aside')).toHaveCount(0);

  expect(pageErrors, `uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
});

test('a deep link into the country step with no draft restarts the wizard', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  await page.goto('/register/country');
  // Nothing to attach a country to — back to step 1, not an orphan screen.
  await page.waitForURL(/\/register\/start/, { timeout: 20_000 });
  await expect(page.locator('schoolus-register-start-page')).toBeAttached();

  expect(pageErrors, `uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
});

test('a sign-in deep link without a draft offers to start registration', async ({ page }) => {
  await page.goto('/register/sign-in');
  const signInPage = page.locator('schoolus-register-sign-in-page');
  await expect(signInPage.locator('sneat-sign-in')).toHaveCount(0);
  await signInPage.getByRole('button', { name: 'Start your registration' }).click();
  await expect(page).toHaveURL(/\/register\/start$/);
});
