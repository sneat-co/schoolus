// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://school-portal.app/"}
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { getStandardSneatProviders, provideAppInfo, provideRolesByType } from '@sneat/app';
import { authRoutes } from '@sneat/auth-ui';
import { SneatUserService } from '@sneat/auth-core';
import { SneatApp } from '@sneat/core';
import { provideContactus } from '@sneat/extension-contactus';
import { provideSchoolus } from '@sneat/extension-schoolus';
import {
  CATALOGUE_THREE_TIERS,
  CheckoutService,
} from '@sneat/extension-schoolus-ui';
import { RandomIdService } from '@sneat/random';
import { BehaviorSubject } from 'rxjs';
import { schoolusAppEnvironmentConfig } from '../environments/environment';
import { appRoutes } from './app.routes';
import { App } from './app';

// Navigating from the home page into a space died in production on sneat.club
// with NG0201 (duplicated pnpm peer instances gave the bundle two copies of
// @sneat/ui and therefore two identities of every InjectionToken) — a class of
// failure that only surfaces when the destination route's components actually
// construct. This spec performs the real navigation with the real routes and
// the real app shell, so a missing token is named here instead of minified in
// a visitor's console.
describe('space route DI', () => {
  const userState$ = new BehaviorSubject<unknown>({
    status: 'authenticated',
    user: { uid: 'u1', isAnonymous: false, emailVerified: true, providerData: [] },
    record: {
      title: 'Test User',
      spaces: { c1: { title: 'Probe School', type: 'company', roles: ['creator'] } },
    },
  });

  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [
        // Mirrors main.ts exactly — the point is to construct the space route
        // under the SAME providers production bootstraps with.
        ...getStandardSneatProviders(schoolusAppEnvironmentConfig),
        ...provideContactus(),
        RandomIdService,
        ...provideSchoolus(),
        provideAppInfo({ appId: 'schoolus' as SneatApp, appTitle: 'Schoolus.app' }),
        provideRouter([...appRoutes, ...authRoutes]),
        provideRolesByType(undefined),
        {
          provide: SneatUserService,
          useValue: { userState: userState$, currentUserID: 'u1', userChanged: userState$ },
        },
      ],
    }),
  );

  it('activates space/company/:id inside the real app shell without DI errors', async () => {
    // The real shell matters: the space route mounts a component into the
    // split pane's named 'menu' outlet as well as the primary outlet, and a
    // provider missing from THAT tree only surfaces when both render — which
    // is exactly how production failed while a router-harness spec passed.
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/space/company/c1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toContain('/space/company/c1');
  });
});

// ---------------------------------------------------------------------------
// The 'schedule' route (plan task 10) mounts calendarius' OWN week view
// (CalendarComponent, selector sneat-calendar) rather than a schoolus-built
// grid. That component's constructor unconditionally injects HappeningService,
// CalendarDayService and CalendariusSpaceService (via CalendarBaseComponent),
// and its descendants (CalendarWeekdayComponent, CalendarAddButtonsComponent)
// unconditionally inject SCHEDULE_NAV_SERVICE — none of them `{ optional: true
// }`. A missing provider is a NullInjectorError at construction, which only
// this real-app-shell harness can catch (see the file header above): a
// shallow component fixture would construct WeeklySchedulePageComponent alone
// and never touch the third-party providers CalendarComponent needs from the
// SPACE ROUTE (schoolus-space.routes.ts's `...provideCalendarius()`).
// ---------------------------------------------------------------------------
describe('schedule route DI (plan task 10 — calendarius week view)', () => {
  const userState$ = new BehaviorSubject<unknown>({
    status: 'authenticated',
    user: { uid: 'u1', isAnonymous: false, emailVerified: true, providerData: [] },
    record: {
      title: 'Test User',
      spaces: { c1: { title: 'Probe School', type: 'company', roles: ['creator'] } },
    },
  });

  function configureTestBed() {
    TestBed.configureTestingModule({
      providers: [
        ...getStandardSneatProviders(schoolusAppEnvironmentConfig),
        ...provideContactus(),
        RandomIdService,
        ...provideSchoolus(),
        provideAppInfo({ appId: 'schoolus' as SneatApp, appTitle: 'Schoolus.app' }),
        provideRouter([...appRoutes, ...authRoutes]),
        provideRolesByType(undefined),
        {
          provide: SneatUserService,
          useValue: { userState: userState$, currentUserID: 'u1', userChanged: userState$ },
        },
      ],
    });
  }

  it('renders the REAL calendarius week view without DI errors (NG0201 / duplicate-instance proof)', async () => {
    // Deliberately does NOT stub or override anything calendarius-related:
    // the point of this test is that the third-party CalendarComponent — with
    // its own real HappeningService / CalendarDayService / CalendariusSpaceService
    // / SCHEDULE_NAV_SERVICE dependencies — constructs successfully under this
    // repo's real provider tree. If any of them were missing (a wrong package
    // version, a duplicated peer instance, a provider wired at the wrong
    // level), this navigation throws synchronously and the test fails with the
    // NullInjectorError / NG0201 stack trace rather than a silent false green.
    //
    // NOTE ON WHAT THIS TEST DOES NOT PROVE: CalendariusSpaceService is
    // registered here as a bare-class `providers: [CalendariusSpaceService]`
    // entry (CalendarComponent's own precedent) — TestBed.overrideProvider
    // cannot intercept that shape (tried while building this test; the
    // override silently no-ops and the real class keeps constructing), so
    // this run reads real, unresolving Firestore data for a probe space that
    // does not exist. That is fine for THIS test (DI wiring only) but means
    // the week view's actual empty/populated CONTENT is not asserted here.
    // schoolus no longer computes that content itself either — the empty
    // state is calendarius' own per-weekday "Nothing scheduled yet", not a
    // schoolus banner (see WeeklySchedulePageComponent's header comment).
    configureTestBed();

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/space/company/c1/schedule');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toContain('/space/company/c1/schedule');
    // The real CalendarComponent's own segmented tab control rendered — proof
    // the third-party component tree actually constructed and painted, not
    // just that routing resolved.
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Week');
  });

  // ---------------------------------------------------------------------------
  // Founder addendum: "Calendar already has buttons to add happenings ... do
  // NOT hide or stub its add/new-happening actions." CalendarAddButtonsComponent
  // / CalendarWeekdayComponent (rendered inside the week view) build their "+"
  // link as `space/${spaceType}/${spaceID}/new-happening?type=...` and navigate
  // there via SCHEDULE_NAV_SERVICE — this proves that exact URL shape actually
  // resolves to a mounted route (calendariusHappeningRoutes in
  // schoolus-routing.ts) rather than a router "no match" (NG04002), i.e. the
  // add-happening action is not a dead link.
  //
  // `history.replaceState({}, '')` before navigating: in a real browser,
  // Angular's Router always writes its OWN non-null state object
  // (`{navigationId, ...}`) via `Location.go()`/`replaceState()` on every
  // navigation, including the very first — calendarius' NewHappeningPageComponent
  // reads `history.state.date` unguarded, relying on that. jsdom's `history`
  // under TestBed's harness does not reproduce that write on a bare
  // `router.navigateByUrl()` with no prior navigation, so `history.state` stays
  // jsdom's own default (`null`) and the read throws — confirmed as a
  // TEST-HARNESS gap, not a production one, via the prod-smoke walk against the
  // REAL built bundle in a real Chromium browser (`nx build` +
  // `node tools/spa-server.mjs` + `playwright test prod-smoke.spec.ts`
  // BASE_URL=http://localhost:4299 — both '/new-happening' and
  // '/happening/:id' render cleanly, no NG0xxx). Seeding a non-null state here
  // reproduces what the real browser already guarantees.
  // ---------------------------------------------------------------------------
  it('the add-happening action resolves to a registered route', async () => {
    configureTestBed();
    history.replaceState({}, '');

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    // The exact URL CalendarAddButtonsComponent.newHappeningUrl() /
    // CalendarWeekdayComponent.goNewHappening() construct for a recurring
    // Monday lesson: space/{type}/{id}/new-happening?type=recurring&wd=mo.
    const navigated = await router.navigateByUrl(
      '/space/company/c1/new-happening?type=recurring&wd=mo',
    );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navigated).toBe(true);
    expect(router.url).toContain('/space/company/c1/new-happening');
  });

  // ---------------------------------------------------------------------------
  // MERGE-BLOCKING finding from adversarial review, fixed here.
  // `HappeningFormComponent.createHappening()` on success does
  // `if (RoutingState.hasHistory()) navController.pop(); else
  // spaceNavService.navigateBackToSpacePage(space, 'calendar')`
  // (calendarius/.../happening-form/happening-form.component.ts). `hasHistory()`
  // is `history.length > 1` counted from `NavigationEnd` events in the CURRENT
  // app instance (sneat-libs' RoutingState) — a full page load straight onto
  // `/new-happening` (bookmark, refresh, shared link, PWA relaunch) has exactly
  // one `NavigationEnd`, so the fallback fires. Proven in a real Chromium run
  // against the built PR bundle before this fix: navigating straight to
  // `/space/company/probe-school-id/calendar` (simulating that fallback) threw
  // NG04002, because schoolus-routing.ts filtered `calendar` out of
  // `calendariusRoutes` entirely — the lesson was created, the screen never
  // moved, and the only visible next step was pressing "Create" again,
  // duplicating it. schoolus-routing.ts now mounts a `calendar` -> `schedule`
  // redirect; this asserts the post-create target actually resolves.
  // ---------------------------------------------------------------------------
  it('the post-create fallback target (calendar) resolves, not NG04002', async () => {
    configureTestBed();

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigated = await router.navigateByUrl('/space/company/c1/calendar');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navigated).toBe(true);
    // redirectTo: 'schedule' — the URL itself changes, proving Angular
    // resolved and followed the redirect rather than landing on a "no match".
    expect(router.url).toContain('/space/company/c1/schedule');
  });
});

// ---------------------------------------------------------------------------
// The upgrade path: school-plans-and-billing AC:existing-school-can-upgrade —
// "a signed-in owner … not in the middle of the /register wizard … tap the
// school home's Upgrade entry point … land on space/:spaceType/:spaceID/plan
// for that specific school."
//
// Walked here rather than asserted as route data, because both halves can be
// individually true and jointly useless: a route nothing links to, or a link
// to a route that does not resolve. The whole point of this page is that it
// does NOT read the wizard's sessionStorage, so `sessionStorage` is cleared
// before the walk — the school comes from the URL or it comes from nowhere.
// ---------------------------------------------------------------------------
describe('upgrade path (school-plans-and-billing stage 5)', () => {
  const userState$ = new BehaviorSubject<unknown>({
    status: 'authenticated',
    user: { uid: 'u1', isAnonymous: false, emailVerified: true, providerData: [] },
    record: {
      title: 'Test User',
      spaces: { c1: { title: 'Probe School', type: 'company', roles: ['creator'] } },
    },
  });

  function configureTestBed() {
    TestBed.configureTestingModule({
      providers: [
        ...getStandardSneatProviders(schoolusAppEnvironmentConfig),
        ...provideContactus(),
        RandomIdService,
        ...provideSchoolus(),
        provideAppInfo({ appId: 'schoolus' as SneatApp, appTitle: 'Schoolus.app' }),
        provideRouter([...appRoutes, ...authRoutes]),
        provideRolesByType(undefined),
        {
          provide: SneatUserService,
          useValue: { userState: userState$, currentUserID: 'u1', userChanged: userState$ },
        },
        // The catalogue is server-side; this walk is about routing and DI, and
        // a test must not reach api.sneat.cloud to prove either.
        {
          provide: CheckoutService,
          useValue: {
            fetchConfig: () => Promise.resolve(CATALOGUE_THREE_TIERS),
            createSession: () => Promise.reject(new Error('not in tests')),
            sessionStatus: () => Promise.resolve({ status: 'complete', mode: 'test' }),
          },
        },
      ],
    });
  }

  it('offers an Upgrade entry point on the school home, pointing at the plan route', async () => {
    configureTestBed();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/space/company/c1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const upgrade = (fixture.nativeElement as HTMLElement).querySelector(
      'ion-item.upgrade',
    ) as HTMLElement | null;
    expect(upgrade, 'no Upgrade entry point on the school home').not.toBeNull();
    expect(upgrade?.textContent).toContain('Upgrade');

    // Pressed for real rather than read off an attribute: a routerLink that
    // points at an unmounted path is a dead link, and only the navigation
    // itself tells the two apart.
    upgrade?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/space/company/c1/plan');
  });

  it('renders the plan page for THAT school, with no wizard state to lean on', async () => {
    sessionStorage.clear();
    configureTestBed();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const navigated = await router.navigateByUrl('/space/company/c1/plan');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navigated).toBe(true);
    expect(router.url).toBe('/space/company/c1/plan');
    const host = fixture.nativeElement as HTMLElement;
    // The real cards, from the real catalogue stub — not a placeholder.
    expect(host.querySelector('schoolus-plan-picker')).not.toBeNull();
    expect(host.textContent).toContain('Choose a plan');
    expect(host.textContent).toContain('Start Pro');
    expect(host.textContent).toContain('Start Business');
    // …and NO claim about a current plan, which this app cannot read for an
    // existing school (school-plans-and-billing Problem #4).
    expect(host.textContent).not.toContain('Your current plan');
  });
});
