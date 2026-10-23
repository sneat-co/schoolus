import { Route } from '@angular/router';
import { provideCalendarius } from '@sneat/extension-calendarius';
import {
  schoolusRoutes,
  SchoolusSpaceMenuComponent,
} from '@sneat/extension-schoolus-ui';
import { SpaceComponentBaseParams } from '@sneat/space-components';

// Thin, schoolus-only space shell. It provides SpaceComponentBaseParams (which
// resolves the active space from the :spaceType/:spaceID route params) to all
// children, then mounts ONLY the template routes — unlike sneat-app's
// @sneat/space-pages, which bundles every extension. This keeps template.app
// decoupled while reusing the published @sneat/space-components context wiring.
export const schoolusSpaceRoutes: Route[] = [
  {
    path: '',
    providers: [
      SpaceComponentBaseParams,
      // Binds SCHEDULE_NAV_SERVICE — required unconditionally by the
      // calendarius week view mounted on 'schedule' (CalendarWeekdayComponent /
      // CalendarAddButtonsComponent inject it with no `{ optional: true }`,
      // so its absence is a NullInjectorError, not a degraded UI). Mirrors
      // sneat-apps' OWN space route wiring exactly: "Extension implementations
      // belong to the space route, never app bootstrap"
      // (sneat-app-space.routes.ts).
      ...provideCalendarius(),
    ],
    children: [
      {
        // schoolus-specific side menu (space selector + the space's lists) instead
        // of the generic SpaceMenuComponent, which hardcodes every sneat-app
        // extension (Assets, Budget, Contacts, …) — none of which exist here.
        path: '',
        component: SchoolusSpaceMenuComponent,
        outlet: 'menu',
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home',
      },
      ...schoolusRoutes,
    ],
  },
];
