---
format: https://specscore.md/decision-specification
status: Approved
---

# Decision: A Group is a school-level grouping on the school's own contacts

**Status:** Approved
**Date:** 2026-09-02
**Owner:** alex
**Tags:** contactus,grouping,privacy,scope
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

A music school teaches a Wednesday ensemble and a Saturday choir. A language school
teaches "B1 Intermediate — Tuesdays" and "Beginners A1 — Thursdays". Both need a
named, persistent grouping that students belong to and a teacher owns. It is the
single most load-bearing noun in the segment after the student.

> **This decision was reworked on 2026-09-02, before any code was written.** Its first
> draft chose *a child Space of type `team`*, ported from `sneat-club`'s Teams. An
> adversarial review of the v1 plan refuted that choice on three independent grounds
> (below), and a follow-up survey of the contactus write surface refuted the review's
> own suggested replacement as well. Both refutations are recorded here in full,
> because the child-Space option is the one a reader who knows `sneat-club` will
> propose again.

### Why not `ClassDbo` — unchanged, and still decisive

`schoolus` appears to already have this: `ClassDbo`, with a live
`POST /v0/schoolus/create_class`. It cannot be used. `ClassDbo.AcademicYearID` is
**required** and validated:

```go
if strings.TrimSpace(v.AcademicYearID) == "" {
    return validation.NewErrRecordIsMissingRequiredField("academicYearID")
}
```

— and there is no endpoint, collection or model anywhere that creates an academic
year. `const4schoolus/collections.go` declares exactly four collections (`classes`,
`enrolments`, `attendance`, `grades`); `IAcademicYear` and `ITerm` exist only as
TypeScript interfaces in the published contract with nothing behind them. Calling
`create_class` means inventing a foreign key that points at nothing. Beyond the
blocker, the shape is wrong for the segment: academic years, terms, homeroom flags and
subject ids are K-12 vocabulary, and a music school's Wednesday ensemble runs
continuously rather than inside a term.

### Why not a child Space — three refutations

**A child Space is unreadable by the school's other staff.** Firestore reads are gated
on the *target* space's own `userIDs`
(`sneat-firebase/firebase/firestore.rules:25-27`). A new child Space's `userIDs` is
`[creator]` only — `create_space.go:111-119` sets `UserIDs: []string{params.User.ID}`,
and `create_child_space.go` never reads `parent.Data.UserIDs` (it reads only
`.Modules` at :61 and `.ParentSpaceID` at :45). `list_child_spaces.go:19-22` gives a
parent-member nothing but the `{id, title, type}` brief, and **no endpoint exists that
adds a member to a child Space**. So in a school with more than one staff member,
every teacher except the group's creator is denied the group's roster. The first
draft's headline claim — that a Group being a Space means "the entire people surface
works inside a group with no additional mechanism" — is false in the opposite
direction: the people surface works for exactly one person.

**The blueprint does not contain the thing being ported.** `sneat-club` has a `teams`
route (`sneatclub-routing.ts:15`) and a `new-team` route (:23) and **no team-detail
route and no roster component at all**; its list links out to `/space/{type}/{id}`
(`teams-page.component.html:34`), and `new-team-page.component.ts:83` navigates *back
to the list* rather than to the created entity — the opposite of this repo's
screen-flow rule. The "near-verbatim port" is real for list-and-create and imaginary
for everything else.

**It forks the person record, and that is the expensive one.** "Placing a student in a
group is making them a contact of that Space" means a student in three groups is
**four independent contact records with no canonical id**, drifting apart as phone
numbers and names are edited. That contradicts this tree's own "reference, never fork"
principle (`school-people`), and it is directly harmful to the committed family
window: there is no single student contact on which to hang a parent relation or a
family-space link. It is cheap to avoid now and expensive to undo once a pilot school
has data.

### What the school-level carrier can actually be — a verified survey

Having rejected the child Space, the question becomes *where the grouping tag lives on
the school's own contact*. Three candidates exist in the published contract. Only one
has a write path today.

| Candidate | Contract | Backend write path | Verdict |
|---|---|---|---|
| A contactus **contact-group document** | `IContactGroupBrief` / `IContactGroupDbo` (`contact-group.ts`, `contact-group-brief.ts`), `CONTACT_GROUP_SERVICE`, and `dal4contactus/contact_group_dto.go` on the Go side | **None.** `api4contactus/routes.go` registers ten routes and not one touches contact groups. `ContactGroupService.getContactGroups()` returns the hardcoded `defaultFamilyContactGroupDTOs` and does not read Firestore at all; only `watchMemberGroupsBySpace` reads the `contact_groups` collection, which nothing writes. | Unusable without a contactus backend change |
| The contact's **`groupIDs` field** | `IContactBase.groupIDs?: readonly string[]` (`contact-base.ts:44`) | **None.** Neither `CreateContactRequest` (`dto4contactus/create_contact.go`) nor `UpdateContactRequest` (`dto4contactus/update_contact_request.go`) carries the field, and `GroupIDs` has zero occurrences anywhere in the contactus Go backend. It is a contract-only field — the same dead-end shape as `ISchoolProfileDbo.schoolType`. | Unusable without a contactus backend change |
| The contact's **`roles` array** | `IContactBase.roles?: readonly string[]` (`contact-base.ts:43`) | **Live.** Set at creation via `with.RolesField` on `CreateContactRequest`, and edited via `update_contact`'s `Roles *SetRolesRequest{add, remove}`. `const4contactus.SpaceMemberRole` is a string alias whose well-known list is advisory, so arbitrary strings persist correctly; the only validation is that `member` may not be removed here. | **The only zero-backend carrier** |

## Decision

**A Group is a named grouping of the school's own contacts — not a child Space, not a
`ClassDbo`, and not a new space type. Every person has exactly one contact record in
the school Space, and group membership is a tag on that record.**

**In v1 the tag rides on the contact's `roles` array under a reserved `group:` prefix
— `group:<groupID>` — because that is the only field with a live write path.** The
`group:` namespace is reserved: no role a user can pick may begin with it, and every
role-filtered people surface MUST ignore `group:`-prefixed entries when matching
`teacher` / `student` / `parent`.

**The intended destination is `groupIDs`**, which already exists in the published
contract and needs only to be threaded through `CreateContactRequest` and
`UpdateContactRequest` in contactus. That is a named upstream ask, not a schoolus
change, and migrating from the prefix to the field is a one-pass rewrite of a tag the
school itself can see and correct.

## Rationale

The deciding consideration is **one canonical person record**. Every alternative that
gives a Group a container of its own — a child Space, a class record with its own
enrolments — makes the same student exist in more than one place. For a product whose
committed next surface is a family window that must resolve "this student, and their
parent" across spaces, a forked student record is not untidiness; it is the thing that
makes the next feature impossible.

The second consideration is that **a grouping is not a tenancy boundary**. The platform
puts an access boundary around a Space, and a school does not want one around its
Wednesday ensemble: every member of staff should see every group. Modelling a group as
a Space asks the access model to express something the school does not mean, and the
deployed rules answer it the wrong way round (creator-only).

The third is that the reuse is still real, just smaller and differently placed. What
ports from `sneat-club` is the *list-and-create shape* — a list with an empty state, a
one-field create form with a `requestID` minted on open, a create that redirects to the
created entity. What does not port is the mechanism underneath it, because
`sneat-club` never built one.

The `group:` prefix is deliberately ugly, and that is a feature: it is visible in the
data, trivially greppable, and impossible to mistake for a settled model. It is a
stopgap wearing a label that says so.

Taking the decision seriously implies: a Group has no Space and therefore no URL of the
form `/space/team/:spaceID` — a Group is a school-scoped route,
`/space/:spaceType/:spaceID/groups/:groupID`; the school menu no longer needs a
child-Space variant, so it is the same five items everywhere; and an **empty Group
cannot persist**, because a group's existence is derived from the contacts carrying its
tag. That last consequence is the sharpest cost and is recorded below.

## Declined Alternatives

### A child Space of type `team` (this decision's own first draft)

Refuted three ways in Context: unreadable by staff other than the creator under the
deployed rules with no add-member endpoint to fix it; a blueprint that contains only
the list-and-create half; and a forked person record that closes the family window.
Any one of the three would be enough on its own.

### A contactus contact-group document

The adversarial review's first-choice replacement, and the shape this decision would
prefer on the merits — a group document carries its own title, emoji and description,
and an empty group persists. It has **no write path**: `api4contactus/routes.go`
registers no group route, and the frontend service returns hardcoded family defaults.
Adopting it means a contactus backend change plus a `sneat-go` pin move, which this
stream is not doing. Recorded as the upstream ask.

### The contact's `groupIDs` field

The review's second-choice replacement, and the correct long-term home. Also has **no
write path**: absent from both the create and the update request DTOs, with zero
occurrences in the contactus Go backend. Choosing it today would mean writing a field
the server drops on the floor — the exact "reads as working, migrates out later"
failure this plan is trying not to repeat.

### `ClassDbo` with a synthetic academic-year id

Writes a fabricated foreign key into a validated required field to get past a check.
The segment does not have academic years anyway, so the model would be carried purely
to be defeated.

### Fix `ClassDbo` first — drop the requirement and add an academic-year model

Legitimate, and the right answer if classes were the target. It lost for v1: backend
work plus a `sneat-go` pin move, arriving at a K-12 shape the segment does not want.

### A first-class `group` space type

Duplicates `team` for a naming preference, and inherits every one of the child-Space
refutations. The amended sneat-specs decision 0006 exists precisely so a subdivision
does not need a new type per product — but the refutation here is not about the type
name, it is about a grouping not wanting a tenancy boundary at all.

## Consequences at Decision Time

**Expected good.** One contact per person, forever — the invariant the family window
needs. Groups work under the deployed rules with zero backend work and zero new
endpoints: every member of staff can read every group, because a group is just a view
over contacts they can already read. Nothing about a group is a second membership
concept parallel to Space membership.

**Expected costs.**

- **An empty Group does not survive a reload.** A group's existence is derived from
  the contacts tagged into it, so "create a group, then add students later" loses the
  group. The create flow must therefore be *name it and pick at least one member*, in
  one screen — a real change from the one-field port, and the reason the Groups
  surface is no longer a small task.
- **The role vocabulary carries a passenger.** Every role filter must skip
  `group:`-prefixed strings, and any surface that renders raw role badges must be
  checked. Contained, but it is a rule that must be tested rather than remembered.
- **A group has no description, emoji or teacher-of-record.** A tag carries a name and
  nothing else. Those fields arrive with the contact-group document, not before.

**The upstream ask, named.** Thread `groupIDs` through contactus'
`CreateContactRequest` and `UpdateContactRequest`, or register create/update/list
routes for contact groups. Either closes every cost above. Both are contactus changes
plus a `sneat-go` pin move, and neither is in this stream's scope.

**`ClassDbo` becomes dead weight in v1.** The backend keeps `create_class`, a
`ClassBrief` aggregate and `enrol_student` that v1 never calls. Untidy but harmless;
removing them is a backend change needing the `sneat-go` pin moved.

**A Group is not yet a scheduled thing.** Nothing links a Group to the Calendarius
happening that is its weekly lesson. This decision leaves that gap open rather than
closing it — but it does make the gap smaller, because a group tag and a happening
participant now both key off the *same* contact id.

## Observed Consequences

**Groups phase B shipped** (plan task 8): a Groups list, create flow, roster
page and add-existing-member flow, all writing `group:<id>` /
`group-name:<id>:<name>` tags through contactus' live `create_contact` and
`update_contact` endpoints.

**The upstream ask sharpened, and turned out not to block shipping.** This
decision's "Platform endpoints (all confirmed registered)" note verified the
Go backend only. The published TypeScript contract had not caught up:
`@sneat/extension-contactus-contract`'s `IUpdateContactRequest` (checked at
0.12.7, latest on npm as of phase B) carries no `roles` field, and
`@sneat/extension-contactus`'s concrete `CONTACT_SERVICE.updateContact()`
(checked at 0.14.8, also latest) calls `validateUpdateContactRequest(request)`
before posting — which throws for a roles-only body, so the typed wrapper
cannot make this write at all. Phase B's `GroupMembershipService` calls
`contactus/update_contact` directly through `SneatApiService` instead — the
same real, already-deployed, server-enforced endpoint (confirmed:
`facade4contactus.validateContactRoleWrite` gates it through
`sneat-core-modules`' `ValidateSpaceMemberRoleWrite`, whose doc comment names
`"group:<id>"` by name as an ordinary, always-writable role), bypassing only
the incomplete client wrapper. **The named upstream ask is now precise:** add
`roles?: { add?: readonly string[]; remove?: readonly string[] }` to
`IUpdateContactRequest` and stop `validateUpdateContactRequest` rejecting a
roles-only request, mirroring `dto4contactus.SetRolesRequest` exactly — a
`sneat-ext-contracts` change, still out of this stream's scope, but now
narrower than "thread `groupIDs` through" above.

**Still true, and unchanged by phase B:** an empty Group cannot persist, a
Group carries no description/emoji/teacher-of-record, and creating a BRAND
NEW person as a Group's first member is not built (phase B's create flow only
offers existing contacts — see plan task 8 for why that is a two-step path
rather than a gap).

**2026-09-02 — Server-side authorization on that endpoint is version-gated —
do not cite it as unconditionally enforced.** An adversarial review of this
PR found the "server-enforced (confirmed: ...)" parenthetical above overclaims
the write's safety for the backend actually running in production today.
`facade4contactus.validateContactRoleWrite`, which gates the write through
`sneat-core-modules`' `ValidateSpaceMemberRoleWrite` (whose doc comment names
`"group:<id>"` by name as an ordinary, always-writable role), was introduced
in `contactus/backend v0.2.0`. The pin deployed to production as of phase B
is `v0.1.14` — three releases earlier — where that function does not exist
at all and `update_contact`'s roles-write path has **zero role-content
authorization**: any authenticated member of the space can add any role
string, to any other contact, unconditionally. The Group write still
functions correctly in this window (nothing rejects `group:<id>`, because
nothing rejects anything), but the "server-enforced" property is real only
from `v0.2.0` onward, once the pending batched contactus/backend pin bump
ships it to production. This is a pre-existing contactus defect, not
something phase B introduced — but phase B is the first frontend caller of
this write path, so it is the first place the gap becomes reachable from a
UI.

## Affected Features

- [schoolus/school-groups](../features/schoolus/school-groups/README.md)
- [schoolus/school-navigation](../features/schoolus/school-navigation/README.md)
- [schoolus/school-people](../features/schoolus/school-people/README.md)
- [schoolus/school-schedule](../features/schoolus/school-schedule/README.md)

How each is affected: `school-groups` is the Feature this decision creates, and it is
rewritten around the tag rather than the child Space; `school-navigation` loses its
child-Space menu variant, because there is no child Space to be in; `school-people`
gains the rule that `group:`-prefixed roles are not people roles; and
`school-schedule` is left with the group-to-lesson link still open, now expressible
through shared contact ids.

---
*This document follows the https://specscore.md/decision-specification*
