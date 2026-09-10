import { CheckoutPlanFacts } from './checkout.service';

/**
 * Turning `/v0/checkout/config`'s FLAT plan list into the TIERS a plan page
 * shows, plus the arithmetic and the currency choice that go with them.
 *
 * Everything here is pure: no Angular, no DOM, no network. The plan page is a
 * sales surface, so the parts that can be wrong in a way a reader would act on
 * — which tier a price belongs to, what a saving actually is, which currency a
 * buyer is quoted — must be testable without rendering anything.
 *
 * The catalogue is the only source of tier facts. Nothing in this file names a
 * plan, a price or a seat count: `schoolus-pro` and `schoolus-business` appear
 * in tests as fixtures, never here.
 */

/** The `-annual` sibling convention the paymentus catalogue uses for ids. */
const ANNUAL_ID_SUFFIX = '-annual';
/** …and for labels: "Pro" / "Pro (annual)". */
const ANNUAL_LABEL_SUFFIX = ' (annual)';

/** A tier: one product, sold monthly and/or yearly. */
export interface IPlanTier {
  /** The plan id with any trailing `-annual` removed — e.g. `schoolus-pro`. */
  readonly key: string;
  /** The tier's own name, without the interval — e.g. `Pro`. */
  readonly label: string;
  readonly monthly?: CheckoutPlanFacts;
  readonly annual?: CheckoutPlanFacts;
}

/** `schoolus-pro-annual` → `schoolus-pro`; anything else unchanged. */
export function tierKeyOfPlanID(planID: string): string {
  return planID.endsWith(ANNUAL_ID_SUFFIX)
    ? planID.slice(0, -ANNUAL_ID_SUFFIX.length)
    : planID;
}

/** `Pro (annual)` → `Pro`; anything else unchanged. */
export function tierLabelOfPlanLabel(label: string): string {
  return label.endsWith(ANNUAL_LABEL_SUFFIX)
    ? label.slice(0, -ANNUAL_LABEL_SUFFIX.length)
    : label;
}

/**
 * Groups the catalogue's plans into tiers, in catalogue order.
 *
 * This replaces the single-tier `plans.find(p => p.interval === 'month')` the
 * page did before, which picked the FIRST monthly plan and labelled it
 * "Business" — under a two-paid-tier catalogue that is Pro's price under
 * Business' name, i.e. a page that undersells by 79 dollars a month.
 */
export function tiersFromPlans(
  plans: readonly CheckoutPlanFacts[] | undefined,
): readonly IPlanTier[] {
  const order: string[] = [];
  const byKey = new Map<string, { monthly?: CheckoutPlanFacts; annual?: CheckoutPlanFacts }>();
  for (const plan of plans ?? []) {
    const key = tierKeyOfPlanID(plan.id);
    let entry = byKey.get(key);
    if (!entry) {
      entry = {};
      byKey.set(key, entry);
      order.push(key);
    }
    // First one wins: a catalogue that ever listed two monthly plans for one
    // tier should not silently swap the price under the reader.
    if (plan.interval === 'year') {
      entry.annual ??= plan;
    } else {
      entry.monthly ??= plan;
    }
  }
  return order.map((key) => {
    const entry = byKey.get(key) as { monthly?: CheckoutPlanFacts; annual?: CheckoutPlanFacts };
    const label =
      entry.monthly?.label ||
      (entry.annual ? tierLabelOfPlanLabel(entry.annual.label) : '') ||
      key;
    return { key, label, monthly: entry.monthly, annual: entry.annual };
  });
}

/** The tier's own facts, from whichever of its two plans the catalogue sent. */
export function tierSeats(tier: IPlanTier): number | undefined {
  return tier.monthly?.staffSeats ?? tier.annual?.staffSeats;
}

export function tierTrialDays(tier: IPlanTier): number | undefined {
  return tier.monthly?.trialDays ?? tier.annual?.trialDays;
}

/**
 * The ONE enforced difference between tiers, in words.
 *
 * `undefined` for `undefined`: a catalogue that publishes no seat model is not
 * a catalogue that publishes "unlimited", and the difference between those two
 * on a pricing card is a promise nobody made. 0 IS unlimited — that is the
 * catalogue's own convention, documented on `staffSeats`.
 */
export function seatLine(seats: number | undefined): string | undefined {
  if (seats === undefined) {
    return undefined;
  }
  if (seats === 0) {
    return 'Unlimited staff members';
  }
  return seats === 1 ? '1 staff member' : `Up to ${seats} staff members`;
}

/** What Free admits. Founder, 2026-09-10: "Free plan is single staff member". */
export const FREE_STAFF_SEATS = 1;

/**
 * EU and EEA member states, as ISO-3166-1 alpha-2 — the countries whose buyers
 * are quoted in euro.
 *
 * One list, one constant, one test. Spelling this out inline in a template
 * expression is how a page ends up quoting a Croatian school in dollars.
 *
 * 27 EU members plus the three non-EU EEA states (IS, LI, NO), which use the
 * euro presentment for the same reason the EU ones do: it is the currency
 * their cards settle in. Not a tax or a legal claim — a presentment choice.
 */
export const EUR_COUNTRY_IDS: readonly string[] = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  'IS', 'LI', 'NO',
];

/** The presentment currencies the catalogue publishes amounts in. */
export type PresentmentCurrency = 'usd' | 'eur' | 'gbp';

/**
 * Which currency to quote a buyer in, from the country they gave us.
 *
 * The catalogue takes no country parameter — it publishes the same numeral in
 * every currency and leaves the choice to the storefront. An unknown country
 * gets the USD base rather than a guess.
 */
export function currencyForCountry(countryID: string | undefined): PresentmentCurrency {
  const code = (countryID || '').trim().toUpperCase();
  if (code === 'GB') {
    return 'gbp';
  }
  return EUR_COUNTRY_IDS.includes(code) ? 'eur' : 'usd';
}

/** An amount and the currency it is actually in. */
export interface IMoney {
  readonly amount: number;
  readonly currency: string;
}

/**
 * The plan's price in the buyer's currency, or the catalogue's own base when
 * that currency is not published (an older deployment sends no `amounts` at
 * all). Never converts: a figure this page shows is one the catalogue set.
 */
export function priceOf(
  plan: CheckoutPlanFacts,
  preferredCurrency?: string,
): IMoney {
  const wanted = (preferredCurrency || '').toLowerCase();
  const published = wanted ? plan.amounts?.[wanted] : undefined;
  return typeof published === 'number'
    ? { amount: published, currency: wanted }
    : { amount: plan.amount, currency: plan.currency };
}

/** A saving, computed from the catalogue rather than asserted. */
export interface IAnnualSaving {
  /** Minor units saved over a year by paying annually. */
  readonly amount: number;
  readonly percent: number;
  readonly currency: string;
  /**
   * Whole months of the monthly price the saving is worth, when it divides
   * exactly — the "2 months free" the founder priced yearly at. Undefined when
   * the two prices do not line up on a whole month, because "1.4 months free"
   * is not an offer anyone made.
   */
  readonly monthsFree?: number;
}

/**
 * The saving from paying yearly, derived from the two catalogue amounts in the
 * currency the buyer is being quoted.
 *
 * Returns undefined when there is nothing honest to claim: no annual plan, a
 * currency mismatch between the two, or an annual price that does not actually
 * save anything.
 */
export function annualSavingOf(
  monthly?: CheckoutPlanFacts,
  annual?: CheckoutPlanFacts,
  preferredCurrency?: string,
): IAnnualSaving | undefined {
  if (!monthly || !annual) {
    return undefined;
  }
  const monthlyPrice = priceOf(monthly, preferredCurrency);
  const annualPrice = priceOf(annual, preferredCurrency);
  if (monthlyPrice.currency.toUpperCase() !== annualPrice.currency.toUpperCase()) {
    return undefined;
  }
  const yearAtMonthlyRate = monthlyPrice.amount * 12;
  const saved = yearAtMonthlyRate - annualPrice.amount;
  if (saved <= 0) {
    return undefined;
  }
  const monthsFree =
    monthlyPrice.amount > 0 && saved % monthlyPrice.amount === 0
      ? saved / monthlyPrice.amount
      : undefined;
  return {
    amount: saved,
    percent: Math.round((saved / yearAtMonthlyRate) * 100),
    currency: annualPrice.currency,
    monthsFree,
  };
}

/**
 * Money, in the currency the catalogue actually names.
 *
 * The arithmetic here (minor units, whole-unit trimming, a non-crashing
 * fallback for a currency code `Intl` rejects) is the part worth testing, and
 * it must not need a rendered component to reach.
 */
export function formatMoney(minorUnits: number, currency: string): string {
  const code = (currency || 'usd').toUpperCase();
  const units = minorUnits / 100;
  const whole = minorUnits % 100 === 0;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(units);
  } catch {
    // An unknown ISO code must not blank the price out.
    return `${code} ${units.toFixed(whole ? 0 : 2)}`;
  }
}

/**
 * The tier name behind a purchased plan id, for the return page: the payer is
 * told what they bought, not what the page last rendered.
 *
 * Prefers the catalogue's own label when the plan list is to hand; falls back
 * to title-casing the id's last segment, which is what a return page loaded
 * without a catalogue still has. Returns undefined for an id it cannot read —
 * the caller then says "your subscription", never a guessed tier.
 */
export function tierNameOfPlanID(
  planID: string | null | undefined,
  plans?: readonly CheckoutPlanFacts[],
): string | undefined {
  const id = (planID || '').trim();
  if (!id) {
    return undefined;
  }
  const fromCatalogue = plans?.find((p) => p.id === id);
  if (fromCatalogue?.label) {
    return tierLabelOfPlanLabel(fromCatalogue.label);
  }
  // `schoolus-pro-annual` → `pro`; `schoolus-business` → `business`.
  const segments = tierKeyOfPlanID(id).split('-').filter(Boolean);
  const last = segments[segments.length - 1];
  if (!last) {
    return undefined;
  }
  return last.charAt(0).toUpperCase() + last.slice(1);
}
