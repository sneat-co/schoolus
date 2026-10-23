import { test, expect } from '@playwright/test';

// Smoke scope (per decision): assert the app boots and routes resolve without
// crashing. A full journey needs an authenticated session + seeded space, which
// is still deferred (plan task 15), so an unauthenticated login redirect is the
// expected path here.
//
// NOTE: this file is currently run by NO workflow — frontend-ci runs
// lint/test/build, and prod-smoke.yml names only prod-smoke.spec.ts. Wiring it
// in (or folding it into prod-smoke) belongs with the authenticated harness.

test('app boots and redirects unauthenticated user to login', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  await page.goto('/');

  // Angular bootstrapped and rendered the app shell.
  await expect(page.locator('schoolus-root')).toBeAttached();

  // Bootstrap + router + auth all work: root redirects to the login route.
  await page.waitForURL(/login/, { timeout: 20_000 });

  expect(pageErrors, `uncaught page errors:\n${pageErrors.join('\n')}`).toEqual(
    [],
  );
});

test('space-scoped people route loads without crashing', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  // Lazy-loads the school space shell + the Students route. A school is a
  // `company` Space; the previous `/space/family/…/lists` probe named a space
  // type and a route this app has never had. Unauthenticated this redirects to
  // login, and the assertion is that the app handles it without throwing.
  await page.goto('/space/company/smoke-test-space/students');

  await expect(page.locator('schoolus-root')).toBeAttached();

  expect(pageErrors, `uncaught page errors:\n${pageErrors.join('\n')}`).toEqual(
    [],
  );
});
