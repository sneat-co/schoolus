import {
  CATALOGUE_ONE_TIER,
  CATALOGUE_THREE_TIERS,
} from './plan-catalogue-fixtures';
import {
  annualSavingOf,
  currencyForCountry,
  EUR_COUNTRY_IDS,
  formatMoney,
  priceOf,
  seatLine,
  tierKeyOfPlanID,
  tierNameOfPlanID,
  tierSeats,
  tierTrialDays,
  tiersFromPlans,
} from './plan-tiers';

// ---------------------------------------------------------------------------
// Grouping the catalogue's flat plan list into tiers.
//
// This is the defect the three-tier page exists to remove: the previous page
// did `plans.find(p => p.interval === 'month')` and rendered the result under
// a hardcoded "Business" heading. Against a catalogue that sells Pro AND
// Business that is Pro's price with Business' name on it — a page that
// undersells by $79/month and mis-sells to every buyer who reads it.
// ---------------------------------------------------------------------------
describe('tiersFromPlans', () => {
  it('yields exactly Free + Business against the catalogue as it answers today', () => {
    const tiers = tiersFromPlans(CATALOGUE_ONE_TIER.plans);
    expect(tiers.map((t) => t.key)).toEqual(['schoolus-business']);
    expect(tiers[0].label).toBe('Business');
    expect(tiers[0].monthly?.id).toBe('schoolus-business');
    expect(tiers[0].annual?.id).toBe('schoolus-business-annual');
  });

  it('yields Pro and Business, in catalogue order, against the three-tier catalogue', () => {
    const tiers = tiersFromPlans(CATALOGUE_THREE_TIERS.plans);
    expect(tiers.map((t) => t.key)).toEqual(['schoolus-pro', 'schoolus-business']);
    expect(tiers.map((t) => t.label)).toEqual(['Pro', 'Business']);
    expect(tiers[0].monthly?.amount).toBe(2000);
    expect(tiers[0].annual?.amount).toBe(20000);
    expect(tiers[1].monthly?.amount).toBe(9900);
    expect(tiers[1].annual?.amount).toBe(99000);
  });

  it('groups by the plan id with any trailing -annual removed', () => {
    expect(tierKeyOfPlanID('schoolus-pro-annual')).toBe('schoolus-pro');
    expect(tierKeyOfPlanID('schoolus-pro')).toBe('schoolus-pro');
    // Not a suffix match on the word anywhere else in the id.
    expect(tierKeyOfPlanID('schoolus-annual-club')).toBe('schoolus-annual-club');
  });

  it('takes the tier name off the annual label when only the annual plan is sold', () => {
    const tiers = tiersFromPlans([CATALOGUE_THREE_TIERS.plans[1]]);
    expect(tiers).toHaveLength(1);
    // "Pro (annual)" is the PLAN's name; "Pro" is the TIER's.
    expect(tiers[0].label).toBe('Pro');
    expect(tiers[0].monthly).toBeUndefined();
    expect(tiers[0].annual?.id).toBe('schoolus-pro-annual');
  });

  it('renders nothing at all for an empty or missing plan list', () => {
    expect(tiersFromPlans([])).toEqual([]);
    expect(tiersFromPlans(undefined)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The seat line — the ONE difference between the tiers that is enforced.
// ---------------------------------------------------------------------------
describe('seatLine', () => {
  it('says what each tier admits, with 0 meaning unlimited', () => {
    expect(seatLine(1)).toBe('1 staff member');
    expect(seatLine(9)).toBe('Up to 9 staff members');
    expect(seatLine(0)).toBe('Unlimited staff members');
  });

  it('claims nothing when the catalogue publishes no seat model', () => {
    // An absent field and "unlimited" must never render the same: today's
    // deployed catalogue sends no staffSeats at all, and a page that read
    // that as unlimited would advertise a cap nobody agreed to.
    expect(seatLine(undefined)).toBeUndefined();
  });

  it('reads the tier’s seats from whichever plan carries them', () => {
    const [pro, business] = tiersFromPlans(CATALOGUE_THREE_TIERS.plans);
    expect(tierSeats(pro)).toBe(9);
    expect(tierSeats(business)).toBe(0);
    expect(tierSeats(tiersFromPlans(CATALOGUE_ONE_TIER.plans)[0])).toBeUndefined();
  });

  it('reads the tier’s trial the same way', () => {
    const [pro] = tiersFromPlans(CATALOGUE_THREE_TIERS.plans);
    expect(tierTrialDays(pro)).toBe(3);
    expect(tierTrialDays(tiersFromPlans(CATALOGUE_ONE_TIER.plans)[0])).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// The yearly saving, and the founder's "2 months free".
// ---------------------------------------------------------------------------
describe('annualSavingOf', () => {
  it('reports two months free where the annual price is exactly ten months', () => {
    const [pro, business] = tiersFromPlans(CATALOGUE_THREE_TIERS.plans);
    const proSaving = annualSavingOf(pro.monthly, pro.annual);
    // 12 × $20 = $240 against $200 → $40, which is exactly 2 × $20.
    expect(proSaving?.amount).toBe(4000);
    expect(proSaving?.monthsFree).toBe(2);
    expect(proSaving?.percent).toBe(17);

    const businessSaving = annualSavingOf(business.monthly, business.annual);
    expect(businessSaving?.amount).toBe(19800);
    expect(businessSaving?.monthsFree).toBe(2);
  });

  it('computes the saving as a real number, and claims no whole months where there are none', () => {
    const [business] = tiersFromPlans(CATALOGUE_ONE_TIER.plans);
    const saving = annualSavingOf(business.monthly, business.annual);
    // 12 × $15 = $180 against $99 → $81, i.e. 45% — and 5.4 months, which is
    // not an offer anyone made, so no month count is claimed.
    expect(saving?.amount).toBe(8100);
    expect(saving?.percent).toBe(45);
    expect(saving?.currency).toBe('usd');
    expect(saving?.monthsFree).toBeUndefined();
  });

  it('computes the saving in the currency the buyer is quoted', () => {
    const [pro] = tiersFromPlans(CATALOGUE_THREE_TIERS.plans);
    const saving = annualSavingOf(pro.monthly, pro.annual, 'eur');
    expect(saving?.currency).toBe('eur');
    expect(saving?.amount).toBe(4000);
    expect(saving?.monthsFree).toBe(2);
  });

  it('claims no saving where none can be proved', () => {
    const [business] = tiersFromPlans(CATALOGUE_ONE_TIER.plans);
    const monthly = business.monthly;
    expect(annualSavingOf(monthly, undefined)).toBeUndefined();
    expect(annualSavingOf(undefined, business.annual)).toBeUndefined();
    // Mixed currencies cannot be subtracted from each other.
    expect(
      annualSavingOf(monthly, { ...business.annual!, currency: 'eur' }),
    ).toBeUndefined();
    // An annual price that saves nothing must not advertise a saving.
    expect(
      annualSavingOf(monthly, { ...business.annual!, amount: 18000 }),
    ).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Which currency a buyer is quoted in.
// ---------------------------------------------------------------------------
describe('currencyForCountry', () => {
  it('quotes a British school in pounds', () => {
    expect(currencyForCountry('GB')).toBe('gbp');
    expect(currencyForCountry('gb')).toBe('gbp');
  });

  it('quotes an EU or EEA school in euro', () => {
    for (const country of ['IE', 'DE', 'FR', 'HR', 'PL', 'SE', 'NO', 'IS', 'LI']) {
      expect(currencyForCountry(country), country).toBe('eur');
    }
  });

  it('quotes everyone else in the catalogue’s base dollars', () => {
    for (const country of ['US', 'CA', 'AU', 'UA', 'CH', 'ZZ', '', undefined]) {
      expect(currencyForCountry(country), String(country)).toBe('usd');
    }
  });

  it('lists the EU/EEA members once, as ISO-3166-1 alpha-2', () => {
    // One list, spelled once — the guard against a template growing its own.
    expect(EUR_COUNTRY_IDS).toHaveLength(30);
    expect(new Set(EUR_COUNTRY_IDS).size).toBe(30);
    for (const code of EUR_COUNTRY_IDS) {
      expect(code, code).toMatch(/^[A-Z]{2}$/);
    }
    // The UK left the EU and is quoted in pounds; Switzerland was never in it.
    expect(EUR_COUNTRY_IDS).not.toContain('GB');
    expect(EUR_COUNTRY_IDS).not.toContain('CH');
    expect(EUR_COUNTRY_IDS).not.toContain('US');
  });
});

describe('priceOf', () => {
  it('takes the buyer’s currency from the catalogue’s published amounts', () => {
    const pro = CATALOGUE_THREE_TIERS.plans[0];
    expect(priceOf(pro, 'eur')).toEqual({ amount: 2000, currency: 'eur' });
    expect(priceOf(pro, 'gbp')).toEqual({ amount: 2000, currency: 'gbp' });
    expect(priceOf(pro, 'usd')).toEqual({ amount: 2000, currency: 'usd' });
  });

  it('falls back to the catalogue’s base when that currency is not published', () => {
    const pro = CATALOGUE_THREE_TIERS.plans[0];
    expect(priceOf(pro, 'chf')).toEqual({ amount: 2000, currency: 'usd' });
    // Today's deployed catalogue publishes no `amounts` at all.
    const business = CATALOGUE_ONE_TIER.plans[0];
    expect(priceOf(business, 'eur')).toEqual({ amount: 1500, currency: 'usd' });
    expect(priceOf(business)).toEqual({ amount: 1500, currency: 'usd' });
  });
});

describe('formatMoney', () => {
  it('formats in the currency the catalogue names, not a hardcoded dollar sign', () => {
    // The page used to print "$" regardless, which is how a page reading "$15"
    // preceded a €15.00 charge.
    expect(formatMoney(1500, 'usd')).toContain('15');
    expect(formatMoney(1500, 'eur')).toContain('15');
    expect(formatMoney(1500, 'eur')).not.toBe(formatMoney(1500, 'usd'));
    expect(formatMoney(2000, 'gbp')).not.toBe(formatMoney(2000, 'usd'));
    // Whole amounts lose the noise, fractional ones keep the cents.
    expect(formatMoney(1500, 'usd')).not.toContain('.00');
    expect(formatMoney(1550, 'usd')).toContain('.50');
    // A code Intl rejects must not blank the price out.
    expect(formatMoney(1500, 'not-a-currency')).toBe('NOT-A-CURRENCY 15');
  });
});

// ---------------------------------------------------------------------------
// Naming the purchase on the return page.
// ---------------------------------------------------------------------------
describe('tierNameOfPlanID', () => {
  it('names the tier the payer actually bought', () => {
    expect(tierNameOfPlanID('schoolus-pro')).toBe('Pro');
    expect(tierNameOfPlanID('schoolus-pro-annual')).toBe('Pro');
    expect(tierNameOfPlanID('schoolus-business')).toBe('Business');
    expect(tierNameOfPlanID('schoolus-business-annual')).toBe('Business');
  });

  it('prefers the catalogue’s own label when it is to hand', () => {
    expect(tierNameOfPlanID('schoolus-pro-annual', CATALOGUE_THREE_TIERS.plans)).toBe(
      'Pro',
    );
  });

  it('names nothing when the session carries no plan', () => {
    // The return page then says "your subscription is active", which is what
    // the verified session actually proves.
    expect(tierNameOfPlanID(undefined)).toBeUndefined();
    expect(tierNameOfPlanID(null)).toBeUndefined();
    expect(tierNameOfPlanID('')).toBeUndefined();
    expect(tierNameOfPlanID('   ')).toBeUndefined();
  });
});
