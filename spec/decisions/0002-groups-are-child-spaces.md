---
format: https://specscore.md/decision-specification
status: Draft
---

# Decision: A Group is a child Space of type `team`, relabelled in the UI

**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Tags:** spaceus,child-spaces,naming,scope
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

A music school teaches a Wednesday ensemble and a Saturday choir. A language school
teaches "B1 Intermediate — Tuesdays" and "Beginners A1 — Thursdays". Both need a
named, persistent grouping that students belong to and a teacher owns. It is the
single most load-bearing noun in the segment after the student.

Two mechanisms in the codebase could carry it, and they are not equivalent.

The first is `schoolus`' own `ClassDbo`, already implemented, with a live
`POST /v0/schoolus/create_class`. It is the obvious candidate and it is a poor fit.
`ClassDbo.AcademicYearID` is **required** and validated:

```go
if strings.TrimSpace(v.AcademicYearID) == "" {
    return validation.NewErrRecordIsMissingRequiredField("academicYearID")
}
```

— and there is no endpoint, collection or model anywhere that creates an academic
year. `const4schoolus/collections.go` declares exactly four collections (`classes`,
`enrolments`, `attendance`, `grades`); `IAcademicYear` and `ITerm` exist only as
TypeScript interfaces in the published contract with nothing behind them. So a class
cannot be created without inventing an academic-year id client-side and writing it
into a required field that nothing validates against a real record. Beyond the
blocker, the shape is wrong for the segment: academic years, terms, homeroom flags
and subject ids are K-12 vocabulary, and a music school's Wednesday ensemble runs
continuously rather than inside a term.

The second is `spaceus` child Spaces, live in production and proven by `sneat-club`,
where a club's teams ("Girls U14") are child Spaces. `CreateChildSpace` takes only
`{spaceID, title, requestID}`, sets `Type: coretypes.SpaceTypeTeam` server-side,
**inherits the parent's module markers**, caps depth at one, and is idempotent on
`requestID`. `ListChildSpaces` returns `{id, title, type}` per child. Both endpoints
are confirmed live. This is the amended sneat-specs decision 0006 "subdivision
marker": `team` is the generic name for *a subdivision of a Space*, not a sports
concept.

The question is therefore not "which do we build" but "does a school group need a
data model of its own, or is it a subdivision of the school?"

## Decision

**A Group is a child Space of type `team`, created with the existing
`spaces/create_child_space` and listed with `spaces/list_child_spaces`. The word
"team" never reaches a school user: the UI calls it a Group throughout. No new space
type is added, and `ClassDbo` is not used in v1.**

## Rationale

A school group *is* a subdivision of the school, and the platform already has
subdivisions. Choosing the child Space is choosing not to model something twice.

The reuse is unusually total. A Group, being a Space, gets contacts of its own, so
placing a student in a group is making them a contact of that Space — which means the
entire people surface works inside a group with no additional mechanism. That single
consequence removes what would otherwise be a membership model, a roster component and
a set of join/leave endpoints.

The alternative's blocker is also decisive on its own. Using `ClassDbo` means writing
a fabricated foreign key into a validated required field to get past a check. That
reads as working, and later has to be migrated out — the specific kind of shortcut this
plan is trying not to take.

Taking the decision seriously implies: group creation is a **one-field form** (the
name), with a `requestID` minted when the form opens so a retry resolves to the same
group; a Group inherits the school's `schoolus` marker and so its own menu can drop the
Groups entry the way `clubMenuItemsFor(isChildSpace)` drops Teams; and the URL will
contain the literal segment `team` (`/space/team/:spaceID`), because routing is by
space type. That last one is visible in the address bar and is the price of the
decision.

## Declined Alternatives

### Use `ClassDbo` and mint a synthetic academic-year id

Writes a fabricated foreign key into a required field to satisfy a validator. The
segment does not have academic years anyway, so the model would be carried purely to
be defeated.

### Fix `ClassDbo` first — drop the requirement and add an academic-year model

A legitimate option, and the right one if classes were the target. It lost for v1: it
is backend work plus a `sneat-go` pin bump, arriving at a weaker version of what child
Spaces already give — a class has no members of its own, a child Space does.

### Add a first-class `group` space type

Duplicates `team` for a naming preference. The amended decision 0006 exists precisely
so a subdivision does not need a new type per product, and `sneat-club` already
relabels the same mechanism as "Teams".

### Model a group as a contactus contact group

Contact groups have no Space of their own, so a group could not carry its own roster
surface or its own future members, and the group↔student relation would become a
second membership concept parallel to the one Spaces already have.

## Consequences at Decision Time

**Expected good.** Groups work on day one with zero backend work, zero new endpoints
and zero new space types — the largest single reuse win in the v1 plan.
`ChildSpacesService` ports essentially verbatim, and the group roster is the school
people surface with a different `spaceID`.

**Expected costs.** The URL says `team` for a thing the UI calls a Group: a small,
permanent wart. Depth is capped at one, so a group cannot contain sub-groups —
acceptable for the segment, and a deliberate platform guard rather than an oversight.

**`ClassDbo` becomes dead weight in v1.** The backend keeps `create_class`, a
`ClassBrief` aggregate and `enrol_student` that v1 never calls. Untidy but harmless;
removing them is a backend change needing the `sneat-go` pin moved, which this stream
is not doing.

**A Group is not yet a scheduled thing.** Nothing links a Group to the Calendarius
happening that is its weekly lesson. That gap is the sharpest open question in the
plan, and it is left open by this decision rather than closed by it.

## Observed Consequences

None observed yet. v1 is not built.

## Affected Features

- [schoolus/school-groups](../features/schoolus/school-groups/README.md)
- [schoolus/school-navigation](../features/schoolus/school-navigation/README.md)
- [schoolus/school-people](../features/schoolus/school-people/README.md)
- [schoolus/school-schedule](../features/schoolus/school-schedule/README.md)

How each is affected: `school-groups` is the Feature this decision creates;
`school-navigation` drops the Groups item inside a Group Space; `school-people` has
its roster surface reused inside a Group Space; and `school-schedule` is left with the
group-to-lesson link still open.

---
*This document follows the https://specscore.md/decision-specification*
