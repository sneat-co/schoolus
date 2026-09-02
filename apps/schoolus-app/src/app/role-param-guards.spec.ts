// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://school-portal.app/"}
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { getStandardSneatProviders, provideAppInfo, provideRolesByType } from '@sneat/app';
import { authRoutes } from '@sneat/auth-ui';
import { SneatUserService } from '@sneat/auth-core';
import { SneatApp } from '@sneat/core';
import { provideContactus } from '@sneat/extension-contactus';
import { provideSchoolus } from '@sneat/extension-schoolus';
import { RandomIdService } from '@sneat/random';
import { BehaviorSubject, filter, firstValueFrom } from 'rxjs';
import { schoolusAppEnvironmentConfig } from '../environments/environment';
import { appRoutes } from './app.routes';
import { App } from './app';

// The RUNTIME half of the staff-only boundary. schoolus-routing.spec.ts's
// "staff-only boundary" describe block inspects route DATA only — the
// declared `inviteRole` on each route — which proves nothing about a visitor
// who types a URL that data never offered. This spec performs the REAL
// navigation with the REAL router and the REAL app shell, exactly like
// space-route-di.spec.ts, so /invite/parent and a crafted /new-person/pupil
// are proven refused at activation time, not merely absent from the menu.
describe('role-param runtime guards', () => {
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
        // Mirrors main.ts, same as space-route-di.spec.ts: the guard runs
        // inside the real router pipeline, so it needs the real providers.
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

  async function navigate(url: string): Promise<Router> {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    // A guard that returns a UrlTree does not continue the requested
    // navigation to a redirected destination — it CANCELS it and schedules a
    // brand new, separate navigation to the redirect target. Awaiting only
    // `navigateByUrl(url)`'s own promise settles as soon as the (cancelled)
    // first navigation finishes, which can be BEFORE that second navigation
    // lands, so `router.url` would still read the refused URL a tick early.
    // Waiting for the next NavigationEnd instead captures whichever
    // navigation actually settles — the original one when nothing redirects,
    // the guard's replacement one when something does.
    const settled = firstValueFrom(
      router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)),
    );
    router.navigateByUrl(url).catch(() => undefined);
    await settled;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return router;
  }

  // --- Finding 1: /invite/:role ---------------------------------------

  it('refuses /invite/parent — a learner invite would grant whole-school read', async () => {
    const router = await navigate('/space/company/c1/invite/parent');
    expect(router.url).not.toContain('/invite/parent');
    expect(router.url).toBe('/space/company/c1/home');
  });

  it('refuses /invite/student for the same reason', async () => {
    const router = await navigate('/space/company/c1/invite/student');
    expect(router.url).not.toContain('/invite/student');
    expect(router.url).toBe('/space/company/c1/home');
  });

  it('allows the one legal invite role: /invite/teacher', async () => {
    const router = await navigate('/space/company/c1/invite/teacher');
    expect(router.url).toBe('/space/company/c1/invite/teacher');
  });

  // --- Finding 2: /new-person/:role -------------------------------------

  it.each(['pupil', 'guardian', 'xyz'])(
    'refuses /new-person/%s — not in the OQ7 write vocabulary, so it must not write',
    async (role) => {
      const router = await navigate(`/space/company/c1/new-person/${role}`);
      expect(router.url).not.toContain(`/new-person/${role}`);
      expect(router.url).toBe('/space/company/c1/home');
    },
  );

  it.each(['teacher', 'student', 'parent'])(
    'allows the three legal write roles: /new-person/%s',
    async (role) => {
      const router = await navigate(`/space/company/c1/new-person/${role}`);
      expect(router.url).toBe(`/space/company/c1/new-person/${role}`);
    },
  );
});
