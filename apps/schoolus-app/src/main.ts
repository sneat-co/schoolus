// Main entry point for template.app
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import {
  getStandardSneatProviders,
  provideAppInfo,
  provideRolesByType,
} from '@sneat/app';
import { SneatApiBaseUrl } from '@sneat/api';
import type { SneatApp } from '@sneat/core';
import { authRoutes } from '@sneat/auth-ui';
import { provideSchoolusInternal } from '@sneat/extension-schoolus-internal';
import { App } from './app/app';
import { appRoutes } from './app/app.routes';
import { schoolusAppEnvironmentConfig } from './environments/environment';
import { registerIonicons } from './register-ionicons';

bootstrapApplication(App, {
  providers: [
    ...getStandardSneatProviders(schoolusAppEnvironmentConfig),
    // Point the API at api.sneat.cloud (Cloud Run backend, which has the
    // schoolus endpoints). This app pins @sneat/api@0.9.0, whose default base
    // is the stale api.sneat.ws (App Engine) — too many versions behind to bump
    // casually, so we override the token here instead. Prod only: on the
    // emulator, getStandardSneatProviders already points at the local API, and
    // this later provider would otherwise clobber that. (Later provider wins.)
    ...(schoolusAppEnvironmentConfig.firebaseConfig.emulator
      ? []
      : [{ provide: SneatApiBaseUrl, useValue: 'https://api.sneat.cloud/v0/' }]),
    // Bind the template contract token (SCHOOLUS_SERVICE) to its concrete
    // implementation. The app is the composition root and may wire -internal.
    ...provideSchoolusInternal(),
    // `as SneatApp`: the template's placeholder appId isn't in @sneat/core's
    // SneatApp union yet. Remove the cast once @sneat/core allows any string
    // (or once the renamed app's id is registered).
    provideAppInfo({ appId: 'schoolus' as SneatApp, appTitle: 'Schoolus.app' }),
    provideRouter([...appRoutes, ...authRoutes]),
    provideRolesByType(undefined),
  ],
}).catch((err) => console.error(err));

registerIonicons();
