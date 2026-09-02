import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { SCHOOL_INVITE_ROLES, SCHOOL_WRITE_ROLES } from './school-roles';

// Route DATA — schoolusRoutes' `inviteRole`, a contacts page's `createRole` —
// only describes what the UI OFFERS a visitor who clicks a link. The `:role`
// URL segment itself is not bound by that data: anyone can type
// /invite/parent or /new-person/guardian into the address bar. The
// staff-only boundary (Decision 0001) and the OQ7 write vocabulary
// (school-roles.ts) are therefore re-checked here, at route ACTIVATION,
// against the real param — and refused with a redirect, not merely left
// undeclared in a route table a guard test inspects statically.
//
// `staticSegment` locates the space-scoped prefix to redirect back to: every
// guarded route's path is `<staticSegment>/:role`, mounted under
// `space/:spaceType/:spaceID`, so cutting `state.url` at `/<staticSegment>/`
// recovers that prefix directly from the URL — simpler and more robust than
// reading the parent snapshot's params, which Angular only merges onto this
// route's own paramMap for empty-path ancestors.
function createRoleParamGuard(
  staticSegment: string,
  allowList: readonly string[],
): CanActivateFn {
  return (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): boolean | UrlTree => {
    const role = route.paramMap.get('role');
    if (role && allowList.includes(role)) {
      return true;
    }
    const router = inject(Router);
    const marker = `/${staticSegment}/`;
    const cut = state.url.indexOf(marker);
    const spacePrefix = cut >= 0 ? state.url.slice(0, cut) : '';
    // Redirect rather than `false`: a blocked `false` leaves a blank
    // <router-outlet> with no explanation. Sending the visitor to the
    // space's own home page is not a claim that they did something
    // reasonable — it is just somewhere that renders.
    return router.parseUrl(`${spacePrefix}/home`);
  };
}

// The ONLY invite role in the whole route table. See the "staff-only
// boundary" describe block in schoolus-routing.spec.ts (which asserts the
// route DATA never declares a learner inviteRole) and the runtime navigation
// spec that proves /invite/parent and /invite/student are refused, not just
// undeclared.
export const inviteRoleGuard: CanActivateFn = createRoleParamGuard(
  'invite',
  SCHOOL_INVITE_ROLES,
);

// The OQ7 WRITE vocabulary. Without this guard, new-person-page.component.ts
// wrote whatever string sat in the URL straight onto the created contact's
// `roles` — so /new-person/pupil (the read-only synonym) or
// /new-person/guardian (nowhere in contactus) would write it. This refuses
// the navigation outright, so the create form never mounts for either.
export const newPersonRoleGuard: CanActivateFn = createRoleParamGuard(
  'new-person',
  SCHOOL_WRITE_ROLES,
);
