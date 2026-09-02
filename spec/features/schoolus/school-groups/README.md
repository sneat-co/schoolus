---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: school-groups

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-groups?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

Ensembles, choirs and language levels — "Wednesday Ensemble", "B1 Intermediate" — as
**child Spaces of type `team`**, created and listed over the two live `spaces/*`
endpoints and called "Group" everywhere a user can see. Ported from `sneat-club`'s
Teams. No new space type, no new endpoint, no backend work.
See [Decision 0002](../../../decisions/0002-groups-are-child-spaces.md).

## Problem

A group is the noun a music or language school organises itself around: lessons are
taught to one, students belong to one, a teacher owns one. Without it, a school has a
flat list of students and no way to express that six of them are the Wednesday
ensemble.

The trap is that `schoolus` appears to already have this: `ClassDbo` and a live
`POST /v0/schoolus/create_class`. It cannot be used. `AcademicYearID` is a validated
required field and **nothing in the system can create an academic year** — the
collection does not exist, the endpoint does not exist, and `IAcademicYear` is a
TypeScript interface with no implementation behind it. Calling `create_class` means
inventing a foreign key that points at nothing. The reasoning is set out in full in
[Decision 0002](../../../decisions/0002-groups-are-child-spaces.md); this Feature
implements its consequence.

## Behavior

### A Group is a child Space

#### REQ: group-is-child-space

A Group MUST be created by `POST /v0/spaces/create_child_space` with a body of
`{spaceID, title, requestID}` and listed by `POST /v0/spaces/list_child_spaces` with
`{spaceID}`. The client MUST NOT send a space type: the platform assigns
`SpaceTypeTeam` server-side and refuses a `team` passed to plain `create_space`. The
Group inherits the parent school's module markers automatically.

#### REQ: idempotent-creation

The create form MUST mint a `requestID` once when the form opens and send the same
value on every submit attempt, so that a retry after a failure resolves to the same
Group rather than creating a second one — the same contract `register_space` uses.

### The user never sees the word "team"

#### REQ: group-labelling

Every user-visible string MUST say "Group" (and "Groups" in the plural). The literal
`team` MUST appear only where the platform requires it: the space type value sent to
and returned by the API, and the `/space/team/:spaceID` URL segment produced by
type-based routing.

### A Group is a working surface, not a name in a list

#### REQ: group-roster

Opening a Group MUST show its own page with the group's title, a link back up to the
parent school, and its roster — the group Space's own `student`-role contacts,
rendered by the same people surface used at school level with the Group's `spaceID`.
An empty roster MUST state that no students have been added to this group yet and
offer the action that adds one.

#### REQ: group-list-and-create

The Groups surface MUST list the school's child Spaces, each row naming the Group and
linking to it, with an empty state for a school that has none and a visible action to
create one. The create form MUST be a **single field** — the Group's name — with a
placeholder drawn from the segment (for example "e.g. Wednesday Ensemble" or
"e.g. B1 Intermediate"). On success it MUST navigate to the new Group's own page
using the returned id, per the repo's screen-flow rule that a create redirects to the
created entity's details.

## Acceptance Criteria

### AC: group-created-as-child-space (verifies REQ:group-is-child-space)

**Scenario:** creating a group creates a child Space
**Given** a school Space and the Groups surface
**When** an administrator creates a Group named "Wednesday Ensemble"
**Then** `spaces/create_child_space` is called with `{spaceID, title, requestID}` and no type, the created Space has type `team` and the school as its parent, and it inherits the school's `schoolus` module marker.

### AC: retry-does-not-duplicate (verifies REQ:idempotent-creation)

**Scenario:** a failed submit retried does not make two groups
**Given** a create-group form that has already failed once
**When** the administrator submits again without reopening the form
**Then** the same `requestID` is sent and the school ends with exactly one "Wednesday Ensemble".

### AC: ui-never-says-team (verifies REQ:group-labelling)

**Scenario:** the school vocabulary is Group
**Given** the Groups list, the create form, the Group page and the side menu
**When** their user-visible text is inspected
**Then** none of it contains the word "team", while the API request/response and the URL segment may still carry the platform's `team` type.

### AC: group-page-shows-roster (verifies REQ:group-roster)

**Scenario:** a group shows who is in it
**Given** a Group with two student contacts
**When** it is opened
**Then** its page shows the group's title, a link up to the school, and both students; and a Group with none says no students have been added to this group yet and offers the add action.

### AC: groups-empty-state (verifies REQ:group-list-and-create)

**Scenario:** a school with no groups
**Given** a newly registered school
**When** the Groups surface is opened
**Then** it states that no groups exist yet and offers the create action, rather than showing a bare empty list.

## Architecture & Dependencies

- **Ported from** — `sneat-club`
  `libs/extensions/sneatclub/runtime/src/lib/services/child-spaces.service.ts`
  (`listChildSpaces` / `createChildSpace`, with the `IChildSpaceBrief` DTOs),
  `.../pages/teams/teams-page.component.{ts,html}` and
  `.../pages/new-team/new-team-page.component.{ts,html}` (the one-field form with
  `crypto.randomUUID()` as the `requestID`).
- **Platform endpoints** — `facade4spaceus.CreateChildSpace` and `ListChildSpaces` in
  `sneat-core-modules/spaceus`; both registered in `api4spaceus/routes.go` and
  confirmed live. Depth is capped at one by
  `"cannot create a child space under a space that is itself a child"`.
- **Roster reuse** — the Group page's roster is
  [school-people](../school-people/README.md) with the Group's `spaceID`; no separate
  membership model exists or is needed.
- **Menu interaction** — a Group Space's menu drops the Groups item, per
  [school-navigation](../school-navigation/README.md) `REQ:group-menu-drops-groups`.
- **CI** — the `groups` and group-detail routes must be added to `prod-smoke.spec.ts`.

## Not Doing

- **Sub-groups** — the platform caps child depth at one, deliberately. A section
  within an ensemble is not modelled.
- **Assigning a teacher to a Group as a first-class field** — a teacher can be a
  contact of the Group with the `teacher` role, which is enough to display; a typed
  "this group's teacher" needs a schoolus record and therefore a backend endpoint.
- **Using `ClassDbo` / `create_class` / `enrol_student`** — blocked on the
  non-existent academic year; see Decision 0002.
- **Group capacity, waiting lists, levels or term dates** — later, and only if a
  pilot school asks.

## Open Questions

- **Does a Group need to be linked to its weekly lesson, and if so, where does the
  link live?** A Group and a Calendarius happening are currently unrelated objects.
  This is the same question [school-schedule](../school-schedule/README.md) raises
  from the other side, and it is the sharpest unknown in the v1 plan.
- **Should the school's own students be visible from a Group's people surface, to add
  an existing student rather than re-creating them?** Adding a student to a Group
  means creating a contact in the Group Space; whether that should copy from, or
  reference, the school-level contact is unresolved — and referencing across Spaces
  is not a mechanism contactus is known to have.
- **Is `create_child_space` reachable by a school administrator who is not the
  owner?** It verifies membership of the parent, which suggests yes, but the role
  requirement has not been confirmed.

---
*This document follows the https://specscore.md/feature-specification*
