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
