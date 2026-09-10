import { seatLine } from './plan-tiers';

/**
 * What the plan page is allowed to say each plan includes.
 *
 * Every line here has a named source. Nothing on the plan page may claim a
 * capability that is not in this file, and nothing goes in this file that is
 * not already asserted somewhere authoritative — a plan card is a sales
 * surface, and an invented bullet on one is a promise the product has to keep.
 */

/**
 * What a registered school can do today — and therefore what Free includes,
 * because Free is simply what every registered school already is.
 *
 * SOURCE: `landings/src/pages/index.astro`, which is the single source of
 * truth for School Portal's live capability claims. Specifically its two
 * `status="live"` ServiceCards ("Teachers, students & parents" and "Weekly
 * lesson schedule") and its third how-it-works step ("Group them into
 * ensembles and levels"). The fourth line is the landing's own privacy/
 * ownership claim, repeated in its final call to action ("Free to start, set
 * up in minutes, and you always own your data") and in its `why` tiles.
 *
 * COPIED, NOT IMPORTED: the landing is an Astro site built and deployed
 * separately (`.github/workflows/deploy-landings.yml`) from this Angular app,
 * so no build-time path exists between them. If the landing's live claims
 * change, change these with them — and note that
 * `spec/features/schoolus/school-landing/README.md` forbids the reverse
 * direction: prices are not to be published on the landing ("Not Doing:
 * Publishing prices on the landing — the plan step already sells from the
 * catalogue"), so the plan page owns price and the landing owns capability.
 *
 * Deliberately NOT included: attendance registers and parent/student sign-in.
 * The landing marks both as not yet shipped ("Attendance registers come later
 * — we are not claiming them yet"; "Coming soon" on family sign-in), and
 * school-landing#REQ:no-false-live-claims forbids claiming either here too.
 */
export const FREE_INCLUDES: readonly string[] = [
  'Teachers, students & parents — three rosters over one set of records, and your teachers get their own sign-in',
  'Groups — name the ensembles and levels your school actually teaches, and see who is in each',
  'Weekly lesson schedule — your week by day, showing each lesson and who is in it',
  'Mobile-first, privacy-first, and you always own your data',
];

/**
 * What EVERY paid tier adds on top of Free, beyond its seat count.
 *
 * IDENTICAL on all paid tiers, and that is the founder's own decision, not an
 * omission: "Pro and busess [sic] differ only in number of staff for now"
 * (2026-09-10). school-plans-and-billing#REQ:honest-extra-lines makes it a
 * rule — these lines "MUST NOT be split or tiered between them" — so this is
 * one array shared by every paid card rather than a per-tier list that could
 * drift into an invented differentiator.
 *
 * SOURCE for both lines: the founder's verbatim list of what the paid plans
 * add (2026-09-10) — "priority support from the School Portal team" and 'a
 * "supports development" line'.
 *
 * The support line deliberately promises no response time and no dedicated
 * channel: REQ:honest-extra-lines forbids copy that "MUST NOT imply a
 * mechanism that does not exist", and no support queue, SLA or channel is
 * built or specified (the Feature's own "Not Doing" says so outright).
 */
export const PAID_ADDS: readonly string[] = [
  'Priority support from the School Portal team',
  'Your subscription supports development',
];

/**
 * Named on the paid tiers, but NOT YET BUILT — rendered in their own "coming"
 * group, never inside the included list.
 *
 * The founder named both as things the paid plans get: "The school's own
 * subdomain, for example <slug>.school-portal.app" and "parent and student
 * portals when they ship" — the second carrying its own "when they ship".
 *
 * school-landing#REQ:no-portal-claims and #REQ:correct-address-claim forbid
 * presenting either as live on the marketing site, and
 * school-plans-and-billing#REQ:honest-extra-lines binds this page to the same
 * framing: "both MUST render with the same 'coming' framing school-landing
 * uses (status='soon'), never as available today."
 *
 * The seam for shipping one: move its line into PAID_ADDS the day the
 * capability is real, and the card renders it as included with no other
 * change.
 */
export const PAID_COMING: readonly string[] = [
  "Your school's own subdomain",
  'Parent and student portals',
];

/**
 * The full included list for a paid tier: its seat count first — the one
 * difference between the paid tiers that is actually enforced — then the lines
 * every paid tier shares.
 *
 * `seats === undefined` (a storefront whose catalogue publishes no seat model)
 * yields the shared lines alone. Claiming a seat count the catalogue does not
 * sell would be the same invention this file exists to prevent.
 */
export function paidTierIncludes(seats: number | undefined): readonly string[] {
  const line = seatLine(seats);
  return line ? [line, ...PAID_ADDS] : [...PAID_ADDS];
}
