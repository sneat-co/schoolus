---
format: https://specscore.org/feature-specification
status: Implementing
---

# Feature: school-groups

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=request-change) |
**Status:** Implementing
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

Ensembles, choirs and language levels — "Wednesday Ensemble", "B1 Intermediate" — as
**named groupings of the school's own contacts**. A person has exactly one contact
record in the school Space, and their group membership is a tag on it. No child Space,
no new space type, no new backend endpoint, no second membership model.
See [Decision 0002](../../../decisions/0002-groups-are-school-level-groupings.md).

## Problem

A group is the noun a music or language school organises itself around: lessons are
taught to one, students belong to one, a teacher owns one. Without it, a school has a
flat list of students and no way to express that six of them are the Wednesday
ensemble.

There are two traps, and this Feature exists downstream of both.

The first is that `schoolus` appears to already have this: `ClassDbo` and a live
`POST /v0/schoolus/create_class`. It cannot be used. `AcademicYearID` is a validated
required field and **nothing in the system can create an academic year** — the
collection does not exist, the endpoint does not exist, and `IAcademicYear` is a
TypeScript interface with no implementation behind it.

The second is subtler and was the first draft of this Feature. A Group looks like a
child Space — `sneat-club` models a club's teams that way, and a Space brings contacts,
a roster surface and a URL for free. It does not survive contact with the membership
model: a new child Space's `userIDs` is `[creator]` only, no endpoint adds a member to
one, and the deployed rules gate reads on the target Space's own `userIDs` — so every
member of staff except the group's creator is denied the group's roster. Worse, making
a student a contact *of the group Space* means a student in three groups is four
independent contact records, which forks exactly the person record the committed
family window needs to be single. Both traps are set out with evidence in
[Decision 0002](../../../decisions/0002-groups-are-school-level-groupings.md); this
Feature implements its consequence.

## Behavior

### One person, one record

#### REQ: one-contact-per-person

A person MUST have exactly **one** contactus contact in the school Space, whatever
number of Groups they belong to. Placing a person in a Group MUST NOT create,
duplicate or copy a contact record, and MUST NOT write person data (names, contact
details, date of birth) anywhere a second time. Group membership is an attribute of
the one canonical contact.

### Group membership is a tag on the contact

#### REQ: group-membership-is-a-tag

A Group MUST be identified by a stable `groupID` minted client-side, and membership
MUST be recorded on the member's contact under the reserved role prefix
`group:<groupID>`. Membership MUST be written with the live endpoints only — the
`roles` field of `POST /v0/contactus/create_contact` when the person is created into a
group, and `POST /v0/contactus/update_contact` with `{roles: {add|remove}}` thereafter.
No other write path may be used, and no schoolus record may mirror the membership.

A Group's display name MUST be stored on its members' contacts alongside the id, so
the name survives without a group document; where a Group's members disagree about its
name, the surface MUST show the most recently written one rather than inventing a
merge.

#### REQ: reserved-group-prefix

The `group:` prefix is **reserved**. No user-chosen role may begin with it, no
role-filtered people surface may match a `group:`-prefixed entry when filtering for
`teacher`, `student` or `parent`, and no surface that renders role badges may render a
raw `group:` string. A test MUST assert the exclusion rather than leaving it to
review.

#### REQ: idempotent-creation

The create-group form MUST mint its `groupID` once when the form opens and use the
same value on every submit attempt, so that a retry after a partial failure converges
on the same Group rather than producing two. Re-applying an existing tag MUST be a
no-op.

### The user sees a Group, and only a Group

#### REQ: group-labelling

Every user-visible string MUST say "Group" (and "Groups" in the plural). Neither the
platform's `team` vocabulary nor the raw `group:<id>` tag may appear in the interface.

### A Group is a working surface, not a name in a list

#### REQ: group-roster

Opening a Group MUST show its own page with the Group's name, a link back up to the
school, and its roster — the school's contacts carrying that Group's tag, rendered by
the same people surface used at school level. Each row MUST link to the person's
one canonical details page. An empty roster MUST state that nobody has been added to
this group yet and offer the action that adds one.

#### REQ: group-list-and-create

The Groups surface MUST list the school's Groups, each row naming the Group and
linking to it, with an empty state for a school that has none and a visible action to
create one. Because a Group's existence is derived from its members, the create flow
MUST take the Group's name **and at least one member** before it commits — a name with
no members does not persist and MUST NOT be presented as if it will. The name field
MUST carry a segment placeholder (for example "e.g. Wednesday Ensemble" or "e.g. B1
Intermediate"). On success it MUST navigate to the new Group's own page using the
minted `groupID`, per the repo's screen-flow rule that a create redirects to the
created entity's details.

## Acceptance Criteria

### AC: group-membership-tags-one-contact (verifies REQ:group-membership-is-a-tag)

**Scenario:** placing a student in a group tags their existing record
**Given** a school Space with a student contact and a Group "Wednesday Ensemble"
**When** an administrator adds that student to the Group
**Then** `contactus/update_contact` is called with the `group:<groupID>` role added to that same contact, no new contact is created, and no schoolus document records the membership.

### AC: one-contact-per-person (verifies REQ:one-contact-per-person)

**Scenario:** a student in three groups is still one person
**Given** a student who belongs to three Groups
**When** the school's contacts are enumerated
**Then** exactly one contact record exists for that student, carrying three `group:` tags, and their name and contact details appear in exactly one document.

### AC: group-tag-is-not-a-people-role (verifies REQ:reserved-group-prefix)

**Scenario:** a group tag never leaks into the people surfaces
**Given** a student contact whose roles are `student` and `group:g-123`
**When** the Teachers, Students and Parents surfaces render and the person's details page shows their role badges
**Then** the student appears only under Students, no surface matches them on the `group:` entry, and no badge or label anywhere shows the literal `group:g-123`.

### AC: retry-does-not-duplicate (verifies REQ:idempotent-creation)

**Scenario:** a failed submit retried does not make two groups
**Given** a create-group form that has already failed once
**When** the administrator submits again without reopening the form
**Then** the same `groupID` is applied and the school ends with exactly one "Wednesday Ensemble".

### AC: ui-never-says-team-or-tag (verifies REQ:group-labelling)

**Scenario:** the school vocabulary is Group
**Given** the Groups list, the create form, the Group page and the side menu
**When** their user-visible text is inspected
**Then** none of it contains the word "team" or a raw `group:` tag.

### AC: group-page-shows-roster (verifies REQ:group-roster)

**Scenario:** a group shows who is in it
**Given** a Group with two student members
**When** it is opened
**Then** its page shows the Group's name, a link up to the school, and both students, each linking to that person's single details page; and a Group whose last member was removed says nobody has been added to this group yet and offers the add action.

### AC: groups-empty-state (verifies REQ:group-list-and-create)

**Scenario:** a school with no groups
**Given** a newly registered school
**When** the Groups surface is opened
**Then** it states that no groups exist yet and offers the create action, rather than showing a bare empty list.

## Architecture & Dependencies

- **Ported from** — `sneat-club`'s
  `.../pages/teams/teams-page.component.{ts,html}` and
  `.../pages/new-team/new-team-page.component.{ts,html}` supply the **shape** only: a
  list with an empty state and a header action, and a form whose request id is minted
  on open. The mechanism underneath does not port — `sneat-club` creates a child Space,
  has no team-detail route and no roster component, and navigates back to the list
  rather than to the created entity.
- **Platform endpoints (all confirmed registered)** —
  `POST /v0/contactus/create_contact` (accepts `roles` via `with.RolesField`) and
  `POST /v0/contactus/update_contact` (accepts `roles: {add, remove}` via
  `SetRolesRequest`). `const4contactus.SpaceMemberRole` is a `string` alias whose
  well-known list is advisory, so a `group:`-prefixed value persists correctly.
- **Read path** — Groups are derived from the contact briefs the people surfaces
  already watch through `CONTACTUS_SPACE_SERVICE.watchContactBriefs(spaceID)`. No new
  read, no new collection, no new subscription.
- **Roster reuse** — the Group page's roster is
  [school-people](../school-people/README.md) filtered on the Group's tag instead of
  on a people role.
- **CI** — the `groups` and group-detail routes must be added to `prod-smoke.spec.ts`.

## Not Doing

- **A group document with a description, emoji, colour or teacher-of-record** — a tag
  carries a name and nothing else. These arrive with the upstream change below, not
  before.
- **An empty Group that persists with no members** — not representable by a tag; the
  create flow takes a first member instead of pretending otherwise.
- **Sub-groups** — a section within an ensemble is not modelled, and with no Space
  involved there is no platform depth cap to lean on either way.
- **Using `ClassDbo` / `create_class` / `enrol_student`** — blocked on the
  non-existent academic year; see Decision 0002.
- **Group capacity, waiting lists, levels or term dates** — later, and only if a
  pilot school asks.
- **Writing `IContactBase.groupIDs`** — the field exists in the published TypeScript
  contract but neither `CreateContactRequest` nor `UpdateContactRequest` carries it and
  the contactus Go backend never reads it. Writing it would be writing a field the
  server drops.

## Open Questions

- **When does `groupIDs` become real?** The clean home for this tag already exists in
  the contract as `IContactBase.groupIDs` and needs only to be threaded through
  contactus' create- and update-contact requests — or, better, joined by
  create/update/list routes for contact-group documents, which would also give a Group
  a description and let an empty one persist. Both are contactus changes plus a
  `sneat-go` pin move, so both are out of this stream's scope. **This is the named
  upstream ask, and the migration off the `group:` prefix is a one-pass rewrite of a
  tag the school can see.**
- **Does a Group need to be linked to its weekly lesson, and if so, where does the
  link live?** A Group is now a set of contact ids, and a Calendarius happening's
  participants are also contact ids — so the two are closer than they were under the
  child-Space design, but nothing yet states the relationship. This is the same
  question [school-schedule](../school-schedule/README.md) raises from the other side.
- **Should a person be removable from a Group by anyone who can see it?** Removing the
  tag is an `update_contact` call, which any member of the school Space can make. That
  matches the flat staff-only permission model v1 ships, and it is worth revisiting
  with the teacher-scoping work rather than inventing a rule here.

---
*This document follows the https://specscore.org/feature-specification*
