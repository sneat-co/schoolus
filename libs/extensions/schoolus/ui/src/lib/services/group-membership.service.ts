import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { Observable } from 'rxjs';
import { groupNameRole, groupRole } from '../school-roles';

// Tags an EXISTING contact into a Group — the write behind
// school-groups#REQ:group-membership-is-a-tag and the primary scenario in
// school-groups#ac:group-membership-tags-one-contact: "contactus/update_contact
// is called with the group:<groupID> role added to that same contact".
//
// THIS DELIBERATELY BYPASSES `CONTACT_SERVICE.updateContact()` — the
// published wrapper from `@sneat/extension-contactus` — and calls
// `contactus/update_contact` directly through SneatApiService instead.
// That is not a shortcut around a working thing; the wrapper cannot make
// this call at all, checked against the LATEST published versions of both
// packages it depends on:
//
//  - `@sneat/extension-contactus-contract`'s `IUpdateContactRequest`
//    (checked at 0.12.7, the latest on npm as of this change) declares
//    `address | ageGroup | gender | names | vatNumber | dateOfBirth` and NO
//    `roles` field at all — unlike the Go backend's own
//    `dto4contactus.UpdateContactRequest`, which has carried
//    `Roles *SetRolesRequest` for some time.
//  - `@sneat/extension-contactus`'s concrete `updateContact(request)`
//    (checked at 0.14.8, also latest) calls
//    `validateUpdateContactRequest(request)` BEFORE posting anything, and
//    that function throws unless one of those SAME six fields is set — so a
//    roles-only request never reaches the network, however it is typed on
//    this end. Widening the local TypeScript type would not help; the
//    exception is a runtime check inside a third-party function, not a
//    compile-time constraint.
//
// The backend side of this call is real and already deployed, not mocked:
// contactus/backend's `update_contact` route is registered
// (api4contactus/routes.go), `dto4contactus.UpdateContactRequest.Roles`
// deserialises exactly `{add, remove}`, and
// `facade4contactus.validateContactRoleWrite` gates every write through
// `sneat-core-modules`' `facade4invitus.ValidateSpaceMemberRoleWrite` — whose
// doc comment names schoolus's `"group:<id>"` BY NAME as an ordinary role
// that stays writable by any contact of the space, precisely because it
// confers no authority over the space. That policy is the reason this write
// needs no enforcement code of its own here: it is already enforced, on the
// server, by the endpoint this call reaches.
//
// A second live route, `change_member_role`
// (`IContactService.changeContactRole` / `contactus/change_member_role`),
// looks like a more "official" way to write a single role onto an existing
// contact. It is not: `api4contactus/routes.go` has it commented out, so it
// 404s in production — the same trap `SchoolusService` already documents for
// the dead `getTimetable()` route. Deliberately not used here; see the guard
// test in group-membership.service.spec.ts.
//
// THE NAMED UPSTREAM ASK — precise this time, not the vaguer "groupIDs
// isn't wired up" note in decision 0002: add
// `roles?: { add?: readonly string[]; remove?: readonly string[] }` to
// `IUpdateContactRequest` and stop `validateUpdateContactRequest` rejecting
// a roles-only request, mirroring `dto4contactus.SetRolesRequest` exactly.
// That is a `sneat-ext-contracts` change (and, once fixed there, needs no
// change to `@sneat/extension-contactus` at all — its `updateContact()` body
// already forwards `request` verbatim to `sneatApiService.post()`), out of
// this repo's reach: publishing a fix there is a fleet-wide npm release, not
// a schoolus-local pin move.
interface IUpdateContactRolesRequest {
  readonly spaceID: string;
  readonly contactID: string;
  readonly roles: { readonly add: readonly string[] };
}

@Injectable({ providedIn: 'root' })
export class GroupMembershipService {
  private readonly sneatApiService = inject(SneatApiService);

  // Adds contactID to groupID, writing BOTH the membership tag and its
  // paired display-name tag in one call — school-roles.ts's
  // groupNameRole/groupRole. Re-adding a tag the contact already carries is
  // a no-op on the server (facade4contactus.updateContactRoles only appends
  // a role it does not already find in the slice), so retrying this call
  // after a partial failure converges rather than duplicating anything.
  addContactToGroup(
    spaceID: string,
    contactID: string,
    groupID: string,
    groupName: string,
  ): Observable<void> {
    const request: IUpdateContactRolesRequest = {
      spaceID,
      contactID,
      roles: {
        add: [groupRole(groupID), groupNameRole(groupID, groupName)],
      },
    };
    return this.sneatApiService.post<void>('contactus/update_contact', request);
  }
}
