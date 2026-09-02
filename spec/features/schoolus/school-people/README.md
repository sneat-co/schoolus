---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: school-people

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

Teachers, Students and Parents are **one component**, mounted at three routes,
distinguished only by the `data` payload on each route — the direct port of
`ClubContactsPageComponent`, which serves Staff, Players, Parents and Venues the same
way. People are contactus contacts read through the injected
`CONTACTUS_SPACE_SERVICE`; School Portal stores no person data of its own.

## Problem

A music or language school's most-used screen is a list of people, sliced three ways:
who teaches here, who learns here, and who to call about a child. Building three
components for three lists of the same shape is the obvious mistake — three
templates, three subscriptions, three places for the empty state to be wrong, and
three files to touch when the row layout changes.

`sneat-club` already solved this in production and the solution is unusually clean:
one page component, and the difference between "Players" and "Parents" is a literal
in the route table. The risk in porting it is subtler — that School Portal starts
copying names, phone numbers and dates of birth into its own documents, which the
platform's own architecture notes call out repeatedly ("they reference, never fork").
The `schoolus` backend already gets this right: `EnrolmentDbo` carries a
`StudentContactID` and a comment stating it "carries NO person data — names and
contact details live in contactus". The frontend must hold the same line.

A second, narrower problem: what to call the roles. `schoolus`' own published contract
declares `SchoolRole` with `'teacher' | 'student' | 'parent'`, while contactus'
`MemberRoleEducation` says `'administrator' | 'principal' | 'pupil' | 'teacher'` —
"pupil", and no parent at all. The two disagree, and picking wrong means a migration.

## Behavior

### One component, three routes

#### REQ: one-filtered-contacts-component

The Teachers, Students and Parents surfaces MUST be a **single** page component
mounted at three routes, each carrying a route `data` payload of the shape
`{title, emoji, roles, inviteRole?}` — the port of `IClubContactsRouteData`. The
component MUST read the payload from `ActivatedRoute.data`, watch contacts for the
active Space, and filter them by the payload's roles. Adding a further slice of the
same people MUST be a new route entry, not a new component.

### People come from contactus, and stay there

#### REQ: contacts-via-contactus

The component MUST obtain contacts through `CONTACTUS_SPACE_SERVICE.watchContactBriefs(spaceID)`
from `@sneat/extension-contactus-contract`, provided by `provideContactus()` at the
composition root. School Portal MUST NOT persist names, contact details, dates of
birth or any other person attribute in `schoolus` documents; any school-specific fact
about a person MUST reference the contact by id.

### The role vocabulary is schoolus', and it is legal

#### REQ: role-strings

The role strings MUST be `teacher`, `student` and `parent`, matching the published
`SchoolRole` contract and the platform's `school-portal/roles-permissions` catalogue.
The Teachers surface MUST additionally match the administrative roles that a small
academy's staff hold — `owner`, `administrator`, `principal` — so the school's
founder appears in their own staff list.

This requires **no upstream change**: `IContactBrief.roles` is typed
`readonly string[]`, and `sneat-club` already ships its own vocabulary
(`player`, `coach`, `parent`, `staff`) as plain literals defined in its routing file.
On the backend, `const4contactus.SpaceMemberRole` is a `string` type alias whose
"well-known" list is advisory, so arbitrary role strings persist correctly. The
`ContactRole` union in the TypeScript contract is **not** the type these strings are
checked against, so its lack of `student`/`parent` does not bind.

### Students and parents are records, not logins

#### REQ: no-invite-for-learners

The Students and Parents surfaces MUST NOT offer an invite action, and MUST NOT
render the "not joined yet" badge, because no join is intended for them in v1 — see
[Decision 0001](../../../decisions/0001-school-people-are-contacts-not-members.md).
The Teachers surface MUST offer both, since staff are invited. Creating a student or
parent MUST therefore use contact creation, not member creation.

### A parent is linked to their child

#### REQ: parent-child-link

It MUST be possible to see which students a parent is related to, and which parents a
student has, using contactus' existing relationship mechanism rather than a schoolus
field. Where the relationship data is not yet captured for a person, the surface MUST
show that plainly rather than implying the person has no family.

## Acceptance Criteria

### AC: three-routes-one-component (verifies REQ:one-filtered-contacts-component)

**Scenario:** three people surfaces share one implementation
**Given** the routes `teachers`, `students` and `parents`
**When** each is opened
**Then** all three activate the same page component, each showing its own title, emoji and role-filtered list taken from the route's `data` payload.

### AC: contacts-filtered-by-role (verifies REQ:role-strings)

**Scenario:** each surface lists only its own people
**Given** a school Space whose contacts include a `teacher`, a `student`, a `parent` and the `owner`
**When** the Teachers surface is opened
**Then** the teacher and the owner are listed and the student and parent are not; and opening Students lists only the student.

### AC: no-person-data-in-schoolus (verifies REQ:contacts-via-contactus)

**Scenario:** School Portal references people rather than copying them
**Given** any school-specific record written by v1
**When** its stored fields are inspected
**Then** the person is referenced by contact id and no name, phone, email or date of birth is duplicated into a schoolus document, and the list obtained its data via the injected `CONTACTUS_SPACE_SERVICE`.

### AC: learners-have-no-invite-affordance (verifies REQ:no-invite-for-learners)

**Scenario:** students and parents are not invited
**Given** the Students and the Parents surfaces
**When** they render, including for a contact with no linked user account
**Then** no invite action is offered and no "not joined yet" badge appears, while the Teachers surface offers an invite and shows the badge for an unclaimed staff member.

### AC: empty-state-is-actionable (verifies REQ:one-filtered-contacts-component)

**Scenario:** a school with no students yet
**Given** a newly registered school with no contacts
**When** the Students surface is opened
**Then** it states that no students have been added yet and offers the action that adds one, rather than rendering a bare empty list.

## Architecture & Dependencies

- **Ported from** — `sneat-club`
  `libs/extensions/sneatclub/runtime/src/lib/pages/contacts/club-contacts-page.component.{ts,html}`
  and the `data: contactsData({...})` route entries in
  `.../sneatclub-routing.ts`; plus
  `.../pages/contact/contact-details-page.component.{ts,html}` for the person details
  surface reached from a row.
- **Reused components** — `@sneat/extension-contactus-ui` already ships
  `contacts-list`, `contacts-list-item`, `contact-details`, `basic-contact-form`,
  `contact-role-badges` and `members-by-role`; prefer these over new markup.
- **Contract** — `CONTACTUS_SPACE_SERVICE` and `IContactBrief` from
  `@sneat/extension-contactus-contract`; implementation bound by `provideContactus()`
  from `@sneat/extension-contactus`, which must be added to the app's bootstrap
  providers in `apps/schoolus-app/src/main.ts` alongside `provideSchoolus()`.
- **Already a dependency** — `@sneat/extension-contactus` and
  `@sneat/extension-contactus-ui` are both pinned at `^0.14.0` in `package.json`, the
  same line `sneat-club` runs (`0.14.2`).
- **Creating people** — `POST /v0/contactus/create_contact` for students and parents;
  `POST /v0/contactus/create_member` only on the Teachers path (see
  [staff-invites](../staff-invites/README.md)). Both confirmed registered.
- **DI regression guard** — mirror `sneat-club`'s `space-route-di.spec.ts`: the
  missing-provider failure this catches surfaces only when a real space route
  activates with both the menu and primary outlets rendering.

## Not Doing

- **Bulk import / CSV** — real demand in this segment, but it is a distinct piece of
  work with its own validation and duplicate-matching design. Deferred, not dismissed.
- **Emergency contacts, medical notes, consent flags** — sensitive fields whose
  visibility rules v1's membership-wide read path cannot express.
- **A separate "Staff" vs "Teachers" split** — a small academy's administrator is
  usually also a teacher; one staff surface matching several role strings is the
  honest shape at this size.
- **Editing a person's roles from these surfaces** — read and create in v1; role
  editing belongs with the permissions work.

## Open Questions

- **Does a parent↔student link exist as a first-class contactus relationship today,
  or only as a contact group?** `REQ:parent-child-link` is written against
  "contactus' existing relationship mechanism" because the platform Features describe
  typed parent/guardian↔student relationships, but the exact contract call has not
  been confirmed in this survey. If it turns out to need an upstream addition, the
  link is deferred and the two lists still ship independently.
- **Should `pupil` be accepted as a synonym on read?** If any existing data anywhere
  used contactus' `MemberRoleEducation` vocabulary, those contacts would be invisible
  to a `student`-only filter. Cheap to tolerate both on read while writing only
  `student`; worth a one-line check before deciding.

---
*This document follows the https://specscore.md/feature-specification*
