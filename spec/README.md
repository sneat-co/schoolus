# Specifications

SpecScore-formatted specifications for **School Portal** (`school-portal.app`),
the `schoolus` Sneat extension.

## Contents

| Directory | Purpose |
|---|---|
| [`features/`](features/README.md) | Feature specifications — one per sub-system |
| [`decisions/`](decisions/README.md) | Decisions — settled choices and why the alternatives lost |
| [`plans/`](plans/README.md) | Plans — how Features get built, in what order |
| [`ideas/`](ideas/README.md) | Pre-spec one-pagers exploring problem-direction-MVP |

## Where to start

The [music & language school v1 plan](plans/music-language-school-v1.md) carries the
current build: what ships without founder input, what is blocked and why, and the
reuse ledger showing which mechanism each capability borrows and from where.

Two decisions govern its shape:
[0001](decisions/0001-school-people-are-contacts-not-members.md) explains why v1 is a
staff-only product, and
[0002](decisions/0002-groups-are-child-spaces.md) why a school Group is a child Space.

## Relationship to the `backstage` specs

The product-level Feature tree for School Portal — the domain model, the role
catalogue, the AI roadmap and the go-to-market — lives in
[`backstage/spec/features/school-portal/`](https://github.com/sneat-co/backstage/tree/main/spec/features/school-portal),
promoted from the
[`school-portal`](https://github.com/sneat-co/backstage/blob/main/spec/ideas/school-portal.md)
and [`education`](https://github.com/sneat-co/backstage/blob/main/spec/ideas/education.md)
Ideas.

The tree here is narrower on purpose: implementation-level Features for this repo,
scoped to what the deployed platform can actually carry today. It follows the
product-repo convention `communitycentrum` uses and so declares `Source Ideas: —`
rather than claiming a cross-repo promotion the linter cannot resolve.

## Open Questions

None at this time.
