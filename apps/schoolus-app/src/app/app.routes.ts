import { Route } from '@angular/router';
import { loginAuthRoute } from '@sneat/auth-ui';
import { sneatAuthGuard } from '@sneat/auth-core';
import type { RegisterSignInPageComponent } from './register/register-sign-in-page.component';

export const appRoutes: Route[] = [
  {
    // Authenticated landing: lists the user's spaces. Unauthenticated visitors
    // are redirected to /login by the auth guard. Replaces the previous
    // redirectTo:'login', which bounced signed-in users back to the login page.
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./home/schoolus-home-page.component').then(
        (m) => m.SchoolusHomePageComponent,
      ),
    canActivate: [sneatAuthGuard],
  },
  {
    // Space-scoped routes host the template pages, mirroring sneat-app's
    // space/:spaceType/:spaceID mount point.
    path: 'space/:spaceType/:spaceID',
    loadChildren: () =>
      import('./space/schoolus-space.routes').then((m) => m.schoolusSpaceRoutes),
  },
  {
    // The landing for invite links: /join/company?id=<inviteID>#pin=<pin>.
    //
    // A school is a `company` Space, so the segment is `company` — porting
    // sneat-club's /join/team verbatim would mint links nobody can land on.
    //
    // Unguarded on purpose: the invitee sees the invite preview BEFORE signing
    // in. The page itself is the shared, product-neutral one from contactus.
    path: 'join/:spaceType',
    loadComponent: () =>
      import('@sneat/extension-contactus-ui').then(
        (m) => m.JoinSpacePageComponent,
      ),
  },
  {
    // Register a school — the unified space-registration wizard
    // (sneat-specs decision 0006): form first, sign-in at the commit point
    // with the visitor's data still on screen, then plan, then onboarding.
    //
    // Deliberately UNGUARDED: an AuthGuard here made the first thing a visitor
    // saw a stock login page — a sign-in wall before any value. Steps that need
    // state (auth, a created space) redirect within the wizard instead.
    path: 'register',
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'start' },
      {
        path: 'start',
        loadComponent: () =>
          import('./register/register-start-page.component').then(
            (m) => m.RegisterStartPageComponent,
          ),
        data: { title: 'Register a school' },
      },
      {
        // Its own step since 2026-09-10: sharing the start screen made the
        // selector read as part of the Continue button.
        path: 'country',
        loadComponent: () =>
          import('./register/register-country-page.component').then(
            (m) => m.RegisterCountryPageComponent,
          ),
        data: { title: 'Where is your school?' },
      },
      {
        path: 'sign-in',
        canDeactivate: [(page: RegisterSignInPageComponent) => page.canLeaveSignIn()],
        loadComponent: () =>
          import('./register/register-sign-in-page.component').then(
            (m) => m.RegisterSignInPageComponent,
          ),
        data: { title: 'Sign in to create your school' },
      },
      {
        path: 'plan',
        loadComponent: () =>
          import('./register/register-plan-page.component').then(
            (m) => m.RegisterPlanPageComponent,
          ),
        data: { title: 'Choose your plan' },
      },
      {
        // Stripe's return URL after embedded checkout (paymentus catalogue).
        path: 'return',
        loadComponent: () =>
          import('./register/register-return-page.component').then(
            (m) => m.RegisterReturnPageComponent,
          ),
        data: { title: 'Payment' },
      },
      {
        path: 'welcome',
        loadComponent: () =>
          import('./register/register-welcome-page.component').then(
            (m) => m.RegisterWelcomePageComponent,
          ),
        data: { title: 'Welcome' },
      },
    ],
  },
  {
    // The one public login page. Same component as the shared @sneat/auth-ui
    // login route (spread later via authRoutes in main.ts; first match wins), plus a route title so the
    // document title reads "School Portal Login - Sign in @ School Portal"
    // instead of the bare app title once the SPA has rendered.
    ...loginAuthRoute,
    data: { title: 'School Portal Login — Sign in' },
  },
  {
    // sneat-auth-menu-item navigates here on sign-out; mirror sneat-app and
    // redirect to the login page (where the sign-in form is shown).
    path: 'signed-out',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    // User profile (linked auth accounts, country). Linked from the side menu's
    // sneat-auth-menu-item "signed in as" row. Guarded like the home page.
    path: 'my',
    loadComponent: () =>
      import('./my/my-profile-page.component').then(
        (m) => m.MyProfilePageComponent,
      ),
    canActivate: [sneatAuthGuard],
    data: { title: 'My profile' },
  },
];
