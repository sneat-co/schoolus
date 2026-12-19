---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: school-navigation

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-navigation?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-navigation?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-navigation?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/schoolus/spec/features/schoolus/school-navigation?op=request-change) |
**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** [school-portal](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
**Supersedes:** —

## Summary

The inside of a school: a **school overview page** and a **side menu** of five items —
Teachers, Students, Parents, Groups, Schedule. Both are ports of the `sneat-club`
mechanism, including the test that stops the menu and the router drifting apart. The
menu is the same five items everywhere, because a school has no child Spaces to be
inside of.

## Problem

Registering a school currently ends on a page whose entire body is the heading
"School Portal" and a second heading, "Classes", with nothing under it, reached
through a side menu with one row. There is no way to get to a person, a group or a
lesson, because there is nowhere to go.

The failure to avoid while fixing this is the one the existing menu component's own
comment describes: the generic `@sneat` `SpaceMenuComponent` "hardcodes every
sneat-app extension — Assets, Budget, Calendar, Contacts, Debts, …, none of which
exist here". A menu that lists surfaces the product does not have is worse than a
short one. The corresponding failure in the other direction is a menu item that
routes nowhere — an orphan the screen-flow standard treats as unfinished — which
`sneat-club` guards against with a test rather than with discipline.

## Behavior

### The menu is data, and every item has a route

#### REQ: menu-items-are-data

The side menu MUST be defined as an exported array of `{path, title, icon}` items in
the runtime library — the port of
`sneat-club`'s `libs/extensions/sneatclub/runtime/src/lib/club-menu-items.ts` — and
consumed from that one array by both the side menu component and any in-page menu
card, so the two cannot drift. A test MUST assert that **every** menu item's `path`
has a matching route in the extension's route table, mirroring `sneat-club`'s
`sneatclub-routing.spec.ts` test `'has a route for every side-menu item'`.

### Five items, each earned by the segment

#### REQ: menu-item-set

The school menu MUST contain exactly these items, in this order:

| Item | Path | Why a music/language school needs it |
|---|---|---|
| Teachers | `teachers` | The staff roster. A music school's teachers are its cost base and its timetable constraint; the owner needs the list to invite them and to assign lessons. |
| Students | `students` | The enrolled learners. The single most-consulted list in the segment — who is on the books. |
| Parents | `parents` | The paying and contactable party for the many under-18 learners a music or language school teaches. Distinct from Students because the contact details differ and the person differs. |
| Groups | `groups` | Ensembles, choirs and language levels — the named cohorts lessons are taught to, as groupings of the school's own contacts. See [Decision 0002](../../../decisions/0002-groups-are-school-level-groupings.md). |
| Schedule | `schedule` | The weekly lesson grid. The segment's other daily artefact alongside the student list. |

Rooms MUST NOT appear in v1: a room would be an Assetus `dwelling` asset, Assetus is
not a dependency of this app, and a typical music or language school runs two to six
rooms that the schedule already names in free text. Adding a Rooms surface would mean
adding an extension dependency to manage a list most such schools keep in their head.

#### REQ: menu-does-not-branch-on-space

The school menu MUST be the same five items for every Space this app renders. It MUST
NOT carry a child-Space variant: a Group is a grouping of the school's own contacts and
has no Space of its own, so `sneat-club`'s `clubMenuItemsFor(isChildSpace)` has nothing
to switch on here and MUST NOT be ported. See
[Decision 0002](../../../decisions/0002-groups-are-school-level-groupings.md).

### The overview page is a real landing, not a placeholder

#### REQ: school-overview

The space-scoped landing at `/space/:spaceType/:spaceID/` MUST replace the current
placeholder with a school overview showing the school's title and, as cards, entry
points into the menu surfaces with live counts where a count is already being read
(for example the number of groups). Below the `lg` breakpoint it MUST render a menu
card built from the same menu array, so the side menu's contents are reachable when
the split pane is collapsed.

The page MUST NOT display a count, a chart or a summary for any capability that does
not exist; an absent capability is absent from the page.

### Every route survives an anonymous walk of the production bundle

#### REQ: production-bundle-safety

Every route this extension adds to `schoolusRoutes` MUST be added to the
`ROUTES` array in `apps/schoolus-app-e2e/src/prod-smoke.spec.ts`, which walks
each route in a real production Angular bundle, **anonymously**, and fails on
any `NG0xxx` runtime error. This is not a functional test — for a guarded
route it proves only that the route resolves and redirects to `/login`
without crashing, not that the signed-in surface works — but it is the only
gate this app has that catches its worst historical failure mode: duplicated
`@sneat/ui` peer instances producing an `NG0201` that appears only in the
built artifact, because dev-mode module resolution collapses the duplicates
that a production bundle does not.

## Acceptance Criteria

### AC: every-menu-item-routes (verifies REQ:menu-items-are-data)

**Scenario:** the menu and the router cannot drift apart
**Given** the exported school menu array and the schoolus route table
**When** the route-coverage test runs
**Then** every menu item's `path` matches a route in the table, and the test fails naming the offending item's title if one does not.

### AC: menu-shows-five-school-items (verifies REQ:menu-item-set)

**Scenario:** a school's side menu offers the five school surfaces
**Given** a signed-in member viewing a school Space
**When** the side menu renders
**Then** it shows Teachers, Students, Parents, Groups and Schedule, each navigating to its space-scoped route, and shows no item for a capability the product does not have.

### AC: menu-has-no-child-space-variant (verifies REQ:menu-does-not-branch-on-space)

**Scenario:** the menu does not branch on the Space
**Given** the exported school menu array and the menu component
**When** they are inspected
**Then** there is one menu array with five items and no `…For(isChildSpace)`-style helper, no menu item is conditional on the Space's type or on a parent Space, and no route in the app renders a Groups surface scoped to anything but the school.

### AC: overview-replaces-placeholder (verifies REQ:school-overview)

**Scenario:** the school landing is a usable page
**Given** a member opening a school Space
**When** the space landing renders
**Then** it shows the school's title and navigable cards into the menu surfaces, it no longer shows the bare "School Portal"/"Classes" placeholder, and it shows no count or summary for a capability that does not exist.

### AC: routes-render-in-production-bundle (verifies REQ:production-bundle-safety)

**Scenario:** every route survives an anonymous walk of the built app
**Given** the production Angular bundle and the `ROUTES` array in `prod-smoke.spec.ts`
**When** each route is visited anonymously
**Then** the page renders — or, for a guarded route, redirects to `/login` — with no `NG0xxx` console or page error, and any route added to `schoolusRoutes` is added to `ROUTES` in the same change.

This is deliberately distinct from `AC:menu-shows-five-school-items`, which
needs a **signed-in** member and asserts what the menu *shows*. An anonymous
walk cannot satisfy that — a guarded route only proves it redirects to
`/login` without crashing, never that a signed-in visitor sees five items —
so this AC exists for what Task 12's anonymous route walk can actually prove,
and Task 12 verifies this one, not `menu-shows-five-school-items`.

## Architecture & Dependencies

- **Ported from** — `sneat-club`
  `libs/extensions/sneatclub/runtime/src/lib/club-menu-items.ts` (+ its
  `club-menu-items.spec.ts`), `.../sneatclub-routing.spec.ts` (the route-coverage
  test), `.../space-menu/sneatclub-space-menu.component.{ts,html}`, and
  `.../pages/club/club-page.component.{ts,html}` (overview + mobile menu card).
- **Replaces / extends here** —
  `libs/extensions/schoolus/ui/src/lib/space-menu/schoolus-space-menu.component.{ts,html}`
  (today: space selector + one "School Portal" row) and
  `libs/extensions/schoolus/ui/src/lib/pages/home/schoolus-space-home-page.component.ts`
  (today: two headings). Routes are added to
  `libs/extensions/schoolus/ui/src/lib/schoolus-routing.ts`.
- **Shell wiring already in place** — `apps/schoolus-app/src/app/space/schoolus-space.routes.ts`
  already mounts the menu component into the named `menu` outlet and provides
  `SpaceComponentBaseParams`; no shell change is needed.
- **Space types** — a school is a `company` Space and that is the only Space this app
  renders. A Group is not a Space (Decision 0002), so no space-type or parent-Space
  branch exists in the menu or the overview. The `sneat-club` blueprint's
  `$isTeam` / `$parentSpaceID` computeds are deliberately **not** ported.
- **CI** — every new route MUST be added to the `ROUTES` array in
  `apps/schoolus-app-e2e/src/prod-smoke.spec.ts`, which walks each route in a real
  production bundle and fails on any `NG0xxx` runtime error. This gate exists because
  duplicate `@sneat/ui` instances once produced an NG0201 that only appeared in the
  built artifact.

## Not Doing

- **A Rooms surface** — justified above; revisit if a pilot school asks for it, at
  which point it is an Assetus `dwelling` list, as NoticeBoard models it. Note the
  founder direction recorded in the [v1 plan](../../../plans/music-language-school-v1.md)'s
  Section B: renting rooms out is committed later and reuses the shared venue-booking
  capability `communitycentrum` is designing, so a Rooms surface here should arrive as
  a consumer of that capability rather than as a schoolus-local asset list.
- **A dashboard with metrics** — attendance rates and unpaid-fee counts need
  capabilities v1 does not have; an empty statistics row is exactly the dishonesty
  this tree is correcting.
- **Per-role menus** — v1 has one audience (staff), so the menu does not branch on
  role. Role-scoped navigation arrives with the portals.
- **A child-Space menu variant** — this Feature's first draft carried
  `REQ:group-menu-drops-groups`, the port of `clubMenuItemsFor(isChildSpace)`. It was
  removed when [Decision 0002](../../../decisions/0002-groups-are-school-level-groupings.md)
  was reworked: a Group is no longer a Space, so there is no child Space for the menu
  to detect and nothing to hide. Recorded rather than silently dropped, because the
  `sneat-club` blueprint still has it and a porter will reach for it.

## Open Questions

- Should the overview page show a **"finish setting up your school"** checklist
  (add teachers → add students → create a group → add a lesson)? It is the strongest
  known device for getting a newly registered school to first value, but it needs a
  notion of "done" per step and would be the first piece of product state that is not
  simply a projection of the graph.
- Should the Groups item be hidden entirely for a school that has none, or shown with
  an empty state? Hiding reduces noise for a one-teacher tutoring studio; showing
  teaches the model. The plan assumes shown-with-empty-state.

---
*This document follows the https://specscore.org/feature-specification*
