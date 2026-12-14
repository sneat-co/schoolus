// Main entry point for template.app
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withRouterConfig } from '@angular/router';
import {
  getStandardSneatProviders,
  provideAppInfo,
  provideRolesByType,
} from '@sneat/app';
import type { SneatApp } from '@sneat/core';
import { authRoutes } from '@sneat/auth-ui';
import { provideContactus } from '@sneat/extension-contactus';
import { provideSchoolus } from '@sneat/extension-schoolus';
import { RandomIdService } from '@sneat/random';
import { App } from './app/app';
import { appRoutes } from './app/app.routes';
import { schoolusAppEnvironmentConfig } from './environments/environment';
import { registerIonicons } from './register-ionicons';

bootstrapApplication(App, {
  providers: [
    ...getStandardSneatProviders(schoolusAppEnvironmentConfig),
    // The people surfaces read through CONTACTUS_SPACE_SERVICE and create
    // through CONTACT_SERVICE; the app is the composition root, so it is the
    // one place allowed to bind those contract tokens to the contactus runtime.
    ...provideContactus(),
    // InviteService (bound by provideContactus) injects RandomIdService, which
    // is NOT providedIn root; getStandardSneatProviders supplies only its
    // RANDOM_ID_OPTIONS. Missing it shows up as NG0201 on the invite pages in
    // the production bundle, which is what prod-smoke exists to catch.
    RandomIdService,
    // Bind the template contract token (SCHOOLUS_SERVICE) to its concrete
    // implementation. The app is the composition root and may wire -internal.
    ...provideSchoolus(),
    // `as SneatApp`: the template's placeholder appId isn't in @sneat/core's
    // SneatApp union yet. Remove the cast once @sneat/core allows any string
    // (or once the renamed app's id is registered).
    //
    // appTitle drives every page's document.title (via @sneat/app-public's
    // PageTitleService/SneatTitleStrategy: "${routeTitle} @ ${appTitle}").
    // "School Portal" matches the product brand shown in the page header and
    // the school-portal.app domain — "Schoolus.app" was the old internal name.
    provideAppInfo({ appId: 'schoolus' as SneatApp, appTitle: 'School Portal' }),
    // A canceled Back during sign-in must keep the original history entry.
    provideRouter([...appRoutes, ...authRoutes], withRouterConfig({
      canceledNavigationResolution: 'computed',
    })),
    provideRolesByType(undefined),
  ],
}).catch((err) => console.error(err));

registerIonicons();
