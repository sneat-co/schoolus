import { expect, test } from '@playwright/test';

/**
 * Production-bundle smoke: walks every expected route of the built app and
 * fails on ANY Angular runtime error in the console.
 *
 * Exists because a class of failure lives only in the production bundle:
 * duplicated pnpm peer instances gave the app two copies of @sneat/ui — two
 * InjectionToken('className') objects — and opening a space died with NG0201
 * in production while every unit test (dev-mode module resolution collapses
 * the duplicates) stayed green. Unit tests prove logic; only the built
 * artifact proves the bundle.
 *
 * Run against a server serving dist/ with SPA fallback:
 *   pnpm exec nx build schoolus-app
 *   node tools/spa-server.mjs dist/apps/schoolus-app/browser &
 *   BASE_URL=http://localhost:4299 pnpm exec playwright test src/prod-smoke.spec.ts
 */

// Every route a visitor can land on. Auth-gated pages redirect to /login —
// that is an expected path too, and it must render without errors.
// NOTE ON WHAT THIS PROVES. The walk is ANONYMOUS. For a guarded route it
// proves the route resolves and redirects to /login without an NG0xxx — not
// that the surface works. That is still the highest-value gate this repo has,
// because the failure it catches (a duplicated @sneat/ui instance) lives only
// in the built artifact. An authenticated, seeded journey is a separate,
// larger piece of work (plan task 15).
//
// This list is HAND-COPIED from the real route tables — apps/schoolus-app's
// app.routes.ts (+ @sneat/auth-ui's authRoutes, an external package this file
// cannot import from), and @sneat/extension-schoolus-ui's schoolus-routing.ts
// — rather than generated, so it can drift from them silently. Verified
// against both as of this fix round (2026-09): the only gap found was
// '/signed-out', added below. Task 2/3/12/14's own route-coverage and
// staff-only-boundary tests catch drift on the schoolus side going forward;
// this file has no equivalent for app.routes.ts or authRoutes, so re-check it
// by hand whenever either changes.
const ROUTES = [
  '/',
  '/login',
  '/register/start',
  '/register/country',
  '/register/sign-in',
  '/register/plan',
  '/register/welcome',
  '/register/return',
  '/my',
  // Reached from the sign-out menu item (app.ts); redirects to /login.
  '/signed-out',
  // The invite landing is UNGUARDED — an invitee sees the preview before
  // signing in — so this one renders for real rather than redirecting.
  '/join/company',
  // Space-scoped surfaces. A school is a `company` Space.
  '/space/company/probe-school-id',
  '/space/company/probe-school-id/teachers',
  '/space/company/probe-school-id/students',
  '/space/company/probe-school-id/parents',
  '/space/company/probe-school-id/groups',
  '/space/company/probe-school-id/groups/new',
  '/space/company/probe-school-id/groups/probe-group-id',
  '/space/company/probe-school-id/groups/probe-group-id/add-member',
  '/space/company/probe-school-id/schedule',
  // calendarius' own routes, mounted alongside 'schedule' so the week view's
  // "+" button and slot taps are not dead links (plan task 10).
  '/space/company/probe-school-id/new-happening',
  '/space/company/probe-school-id/happening/probe-happening-id',
  // The post-create fallback target HappeningFormComponent navigates to when
  // there is no router history (a fresh page load onto 'new-happening') —
  // found missing in adversarial review (real NG04002), fixed as a redirect
  // to 'schedule'.
  '/space/company/probe-school-id/calendar',
  '/space/company/probe-school-id/new-person/student',
  '/space/company/probe-school-id/new-person/parent',
  '/space/company/probe-school-id/new-person/teacher',
  '/space/company/probe-school-id/contact/probe-contact-id',
  '/space/company/probe-school-id/invite/teacher',
  // The upgrade path for a school that already exists
  // (school-plans-and-billing stage 5). It renders the same plan cards the
  // wizard's own step does, so it exercises the Stripe client and the
  // catalogue fetch outside the wizard's sessionStorage context.
  '/space/company/probe-school-id/plan',
];

// Angular runtime errors (NG0201 no-provider, NG04002 no-route, ...). Network
// noise from Firebase against a probe backend is not a bundle defect and is
// deliberately not matched.
const ANGULAR_ERROR = /NG0\d{3,4}/;

for (const route of ROUTES) {
  test(`renders ${route} without Angular runtime errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error' && ANGULAR_ERROR.test(m.text())) {
        errors.push(m.text());
      }
    });
    page.on('pageerror', (e) => {
      if (ANGULAR_ERROR.test(String(e))) {
        errors.push(String(e));
      }
    });

    await page.goto(route);
    await expect(page.locator('ion-app')).toBeVisible();
    // Wait until Angular reports the app settled — lazy chunks loaded, route
    // activation finished — so late DI failures have surfaced. Deterministic,
    // unlike a sleep. Testability is exposed in production builds by default.
    await page.waitForFunction(() => {
      const w = window as unknown as {
        getAllAngularTestabilities?: () => { isStable(): boolean }[];
      };
      const all = w.getAllAngularTestabilities?.();
      return !all || all.every((t) => t.isStable());
    });

    expect(errors, `Angular errors on ${route}:\n${errors.join('\n')}`).toEqual([]);
  });
}
