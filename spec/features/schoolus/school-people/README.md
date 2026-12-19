---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: school-people

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-people?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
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
The disagreement is now **settled** below (`REQ:role-strings`): the survey found that
`student` and `guardian` appear nowhere in contactus at all, in Go or TypeScript,
while `pupil` is real but confined to a published union nothing checks against.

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

School Portal MUST **write** exactly three people roles: `teacher`, `student` and
`parent`, matching the published `SchoolRole` contract and the platform's
`school-portal/roles-permissions` catalogue. The Teachers surface MUST additionally
match the administrative roles that a small academy's staff hold — `owner`,
`administrator`, `principal` — so the school's founder appears in their own staff list.

The Students surface MUST additionally **accept `pupil` as a read-time synonym** for
`student`, and MUST NEVER write it. `MemberRoleEducation` in the published contactus
contract is `'administrator' | 'principal' | 'pupil' | 'teacher'`, so another product
writing that vocabulary into a shared Space would otherwise leave its learners
invisible to a `student`-only filter. schoolus has no existing data either way, so this
is a one-line filter plus a test and carries no migration risk.

`guardian` MUST NOT be used. It appears nowhere in contactus — zero occurrences in
either the Go backend or the TypeScript contract — despite `school-people` and
`backstage/school-portal/roles-permissions` both speaking of "parent/guardian". The
role is `parent`; the *kind* of relationship a person has to a student is carried by
contactus' own `FamilyMemberRelation`, not by inventing a second role string.

This requires **no upstream change**: `IContactBrief.roles` is typed
`readonly string[]`, and `sneat-club` already ships its own vocabulary
(`player`, `coach`, `parent`, `staff`) as plain literals defined in its routing file.
On the backend, `const4contactus.SpaceMemberRole` is a `string` type alias whose
"well-known" list is advisory, so arbitrary role strings persist correctly. The
`ContactRole` union in the TypeScript contract is **not** the type these strings are
checked against, so its lack of `student`/`parent` does not bind.

#### REQ: group-tags-are-not-people-roles

Role matching MUST ignore any role beginning with the reserved `group:` prefix, which
[school-groups](../school-groups/README.md) uses to carry group membership on the same
`roles` array. A person's group tags MUST NOT make them appear on Teachers, Students or
Parents, and MUST NOT be rendered as a role badge on their details page.

### Adding a person is a first-class action

#### REQ: create-person

Each of the Teachers, Students and Parents surfaces MUST offer an action that adds a
person, reachable both from the surface's header and from its empty state, and the
person's details page MUST be where that action lands on success (per the repo's
screen-flow rule).

Creating a **student or a parent** MUST call `POST /v0/contactus/create_contact` with
the role in its `roles` field, and MUST NOT call `contactus/create_member`. This is the
boundary, not a preference: `create_member` force-appends the platform `member` role,
which puts the person on the path whose invite claim writes their uid into
`space.userIDs` and grants whole-subtree read. Creating a **teacher** goes through
[staff-invites](../staff-invites/README.md), which is the one path that intends
membership.

`sneat-club` supplies no blueprint here — it has no create-contact page at all, and
creates every person through the invite flow. This surface is therefore new code
against a live endpoint rather than a port.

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

**The mechanism exists and is named**, so this is assembly rather than invention:
`facade4contactus/get_related_contacts.go:15-16` defines `RelatedAsParent` /
`RelatedAsChild`; `ContactDbo` carries `WithRelatedAndIDs`
(`dbo4contactus/contact_dbo.go:24`); `briefs4contactus/with_contacts.go:120-128`
exposes `ParentContactBrief()`; `update_parent_contact.go:26` already sets
`contactBrief.RelatedAs = RelatedAsChild`; the published contract carries a real
`FamilyMemberRelation` enum (`member-types.ts:19-29` — child, cousin, grandparent,
grandparentInLaw, parent, parentInLaw, partner, sibling, spouse); and contactus ships a
**working relationship form** at
`contactus/frontend/.../relationship-form/contact-relationship-form.component.ts:140-154`.

Two caveats must be carried rather than discovered later. `GetRelatedContacts` is
**single-space** (`get_related_contacts.go:21,38`): a relation does not traverse Spaces,
which is precisely what the family window will have to change. And `RelatedAs` is a
free-form string whose validation checks only for leading and trailing whitespace
(`sneat-go-core/models/dbmodels/with_related_as.go:14-15,28-35`) — the vocabulary is a
convention, not an enforced enum, so schoolus MUST write the `FamilyMemberRelation`
values and not variants of its own.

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

### AC: pupil-is-read-only-synonym (verifies REQ:role-strings)

**Scenario:** a learner written by another product's vocabulary is still visible
**Given** a school Space containing one contact whose only role is `pupil` and one whose only role is `student`
**When** the Students surface is opened, and when School Portal itself creates a learner
**Then** both contacts are listed, and every role String School Portal writes is `student` — `pupil` is never written, and `guardian` appears nowhere in the app at all.

### AC: group-tags-excluded-from-people-surfaces (verifies REQ:group-tags-are-not-people-roles)

**Scenario:** a group tag is not a people role
**Given** a contact whose roles are `student` and `group:g-123`
**When** the Teachers, Students and Parents surfaces render and the contact's details page shows its role badges
**Then** the contact appears only under Students, no surface matches on the `group:` entry, and no badge renders the literal `group:g-123`.

### AC: creating-a-learner-uses-create-contact (verifies REQ:create-person)

**Scenario:** adding a student does not make them a member
**Given** the Students surface, empty
**When** an administrator uses its add action to create a student and the create succeeds
**Then** the request went to `contactus/create_contact` carrying the `student` role, no call to `contactus/create_member` was made, no invite was minted, and the app navigated to that new person's details page using the returned contact id.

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
  [staff-invites](../staff-invites/README.md)). Both confirmed registered. Note there
  is **no blueprint to port**: `sneat-club` contains no create-contact page and creates
  every person through `MemberInvitesService.invitePersonToSpace()`, which posts to
  `create_member` — the exact call the learner path must not make.
- **DI regression guard** — `apps/schoolus-app/src/app/space-route-di.spec.ts`
  **already exists** in this repo, mirroring `sneat-club`'s: the missing-provider
  failure it catches surfaces only when a real space route activates with both the menu
  and primary outlets rendering. What remains is to make it construct under the same
  providers production bootstraps with, once `provideContactus()` is added.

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

- **Should the parent↔child link be *editable* from School Portal in v1, or only
  displayed?** The mechanism is confirmed and the form exists upstream (see
  `REQ:parent-child-link`), so displaying it is cheap. Writing it means deciding which
  `FamilyMemberRelation` values a school may set and who may set them — a smaller
  question than it looks, but not one this Feature answers.
- **Does the single-space limit on `GetRelatedContacts` need closing before, or with,
  the family window?** A relation that does not traverse Spaces is fine while
  everything lives in the school Space and fatal the moment a family Space exists. It
  belongs to the access-model design, and is recorded here so the constraint is not
  rediscovered from a bug.

*Closed by this revision:* whether a typed parent↔student relationship exists (it does
— see `REQ:parent-child-link`), and whether `pupil` should be tolerated on read (it is,
on read only — see `REQ:role-strings`).

---
*This document follows the https://specscore.org/feature-specification*
