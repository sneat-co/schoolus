import { test, expect } from '@playwright/test';

/**
 * The registration journey up to the commit point, walked as a visitor walks
 * it: form, country, then the summary they sign in underneath.
 *
 * Deliberately stops before "Create". Everything up to that press is
 * null-action — nothing is created and nobody is charged — so the whole walk
 * runs UNAUTHENTICATED, with no credentials of any kind. Creating a school
 * needs a real account and leaves a real record; that belongs with the
 * authenticated harness (plan task 15), not here.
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
  await expect(signInPage).toContainText('Continue with Google');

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
