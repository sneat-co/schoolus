import {
  ChangeDetectionStrategy,
  Component,
  computed,
  EventEmitter,
  inject,
  Input,
  Output,
  signal,
} from '@angular/core';
import { IonButton } from '@ionic/angular/ion-button';
import { IonCard } from '@ionic/angular/ion-card';
import { IonCardContent } from '@ionic/angular/ion-card-content';
import { IonCardHeader } from '@ionic/angular/ion-card-header';
import { IonCardSubtitle } from '@ionic/angular/ion-card-subtitle';
import { IonCardTitle } from '@ionic/angular/ion-card-title';
import { IonNote } from '@ionic/angular/ion-note';
import { IonSegment } from '@ionic/angular/ion-segment';
import { IonSegmentButton } from '@ionic/angular/ion-segment-button';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { loadStripe } from '@stripe/stripe-js';
import { CheckoutPlanFacts, CheckoutService } from './checkout.service';
import { FREE_INCLUDES, PAID_COMING, paidTierIncludes } from './plan-features';
import {
  currencyForCountry,
  formatMoney,
  FREE_STAFF_SEATS,
  IPlanTier,
  annualSavingOf,
  priceOf,
  seatLine,
  tierSeats,
  tierTrialDays,
  tiersFromPlans,
} from './plan-tiers';

/**
 * The plan cards — Free plus one card per paid tier the catalogue sells —
 * and the embedded Stripe Checkout they open.
 *
 * ONE component for both places plan selection happens: step 4 of the
 * registration wizard, and `space/:spaceType/:spaceID/plan` for a school that
 * already exists (school-plans-and-billing Stage 5). Everything that differs
 * between them is an input: which space is being paid for, which country
 * decides the currency, and what "Continue with Free" means next. A second
 * copy of this card grid would drift on the exact copy the honesty REQs bind.
 *
 * Layout, per the founder (2026-09-10): "'Continue with Free' is outside of
 * free card. Should be in the card. And cards should show what they include
 * and how they different. For exampme Business: everything in Free + {list}.
 * The pricing details should be below monthly/yearly tabs. The plan details
 * above tabs probably." So every card owns its own call to action, and inside
 * a paid card the order is details → tabs → price.
 *
 * Three honesty rules govern it:
 *
 *  1. **Tiers come from the catalogue, never from the template.** No plan
 *     name, price, seat count or trial length is typed here — they are read
 *     from `GET /v0/checkout/config`. The page this replaced took
 *     `plans.find(p => p.interval === 'month')` and rendered it under a
 *     hardcoded "Business" heading, which against a two-paid-tier catalogue
 *     puts Pro's price under Business' name.
 *  2. **Feature lines come from `plan-features.ts` only**, which names a
 *     source for each, and the not-yet-built ones render in their own "coming"
 *     group — never inside the included list
 *     (school-plans-and-billing#REQ:honest-extra-lines).
 *  3. **The price names its own currency**, chosen from the buyer's country
 *     against the catalogue's published `amounts`. Never converted, never
 *     guessed: a figure shown here is one the catalogue set.
 *
 * If the storefront is not sellable yet (catalogue not bootstrapped for this
 * mode, or offline), only Free renders — honestly, with no dead buy button.
 */
@Component({
  selector: 'schoolus-plan-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonNote,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
  ],
  template: `
    @if ($checkoutOpen()) {
      <!-- Stripe mounts its embedded form here. -->
      <div id="embedded-checkout"></div>
      <ion-button expand="block" fill="clear" size="small" (click)="closeCheckout()">
        ← Back to plans
      </ion-button>
    } @else {
      <div class="plans">
        <!-- FREE. No catalogue entry: it is simply what every registered
             school already is. Its own button lives inside it. -->
        <ion-card class="plan free">
          <ion-card-header>
            <ion-card-title>Free</ion-card-title>
            @if ($freeIsCurrentPlan()) {
              <ion-card-subtitle>Your current plan</ion-card-subtitle>
            }
          </ion-card-header>
          <ion-card-content>
            <ul class="includes">
              @if (freeSeatLine(); as line) {
                <li class="seats">{{ line }}</li>
              }
              @for (line of freeIncludes; track line) {
                <li>{{ line }}</li>
              }
            </ul>
            <p class="price"><span class="amount">{{ freePrice() }}</span></p>
            <p class="billing"><ion-note>Nothing to pay, ever</ion-note></p>
            <ion-button expand="block" fill="outline" (click)="chooseFree()">
              Continue with Free
            </ion-button>
          </ion-card-content>
        </ion-card>

        <!-- One card per PAID TIER the catalogue sells, in catalogue order. -->
        @for (tier of paidTiers(); track tier.key) {
          <ion-card [class]="cardClass(tier)">
            <ion-card-header>
              <ion-card-title>{{ tier.label }}</ion-card-title>
              <ion-card-subtitle>Paid plan</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <!-- 1. What it includes, above the tabs. -->
              <p class="everything"><strong>Everything in Free, plus:</strong></p>
              <ul class="includes">
                @for (line of includesOf(tier); track line) {
                  <li>{{ line }}</li>
                }
              </ul>
              <!-- …and, separately, what is NOT here yet. -->
              <div class="coming">
                <p class="coming-title">
                  <ion-note>Coming later — not available yet:</ion-note>
                </p>
                <ul class="soon">
                  @for (line of comingLines; track line) {
                    <li><ion-note>{{ line }}</ion-note></li>
                  }
                </ul>
              </div>

              <!-- 2. The billing period. -->
              <ion-segment [value]="$interval()" (ionChange)="onIntervalChange($event)">
                <ion-segment-button value="month">Monthly</ion-segment-button>
                @if (tier.annual) {
                  <ion-segment-button value="year">Annual</ion-segment-button>
                }
              </ion-segment>

              <!-- 3. The price for that period. -->
              @if (planOf(tier); as p) {
                <p class="price">
                  <span class="amount">{{ price(p) }}</span>
                  <span class="per">{{ p.interval === 'year' ? '/year' : '/month' }}</span>
                </p>
                <p class="billing">
                  <ion-note>
                    Billed {{ p.interval === 'year' ? 'yearly' : 'monthly' }} in
                    {{ currencyOf(p) }}
                  </ion-note>
                </p>
                @if (p.interval === 'year' && savingOf(tier); as saving) {
                  <p class="saving">
                    <ion-note color="success">
                      @if (saving.monthsFree; as months) {
                        {{ months }} month{{ months === 1 ? '' : 's' }} free —
                      }
                      save {{ money(saving.amount, saving.currency) }} a year
                      ({{ saving.percent }}%) versus paying monthly
                    </ion-note>
                  </p>
                }
                @if (trialDaysOf(tier); as days) {
                  <p class="trial">
                    <ion-note>
                      {{ days }}-day free trial. Stripe collects your card today and
                      billing starts when the trial ends.
                    </ion-note>
                  </p>
                }
              }

              @if ($errorTier() === tier.key) {
                <p class="error"><ion-note color="danger">{{ $error() }}</ion-note></p>
              }
              <ion-button expand="block" [disabled]="$busy()" (click)="buy(tier)">
                @if ($busy() && $buyingTier() === tier.key) {
                  <ion-spinner name="dots" />
                } @else {
                  Start {{ tier.label }}
                }
              </ion-button>
            </ion-card-content>
          </ion-card>
        } @empty {
          @if ($plansUnavailable()) {
            <ion-card class="plan unavailable">
              <ion-card-content>
                <ion-note>
                  Paid plans are being set up — you are on Free and can upgrade
                  any time.
                </ion-note>
              </ion-card-content>
            </ion-card>
          }
        }
      </div>

      @if (paidTiers().length) {
        <p class="fx">
          <ion-note>
            Prices shown in {{ displayCurrency() }}. Stripe charges the same amount
            in your card's currency where supported.
          </ion-note>
        </p>
      }
    }
  `,
  styles: `
    .plans {
      display: grid;
      gap: 0.5rem;
      /* One column on a phone, and as many as fit above that — the same grid
         serves a two-card and a three-card catalogue with no breakpoint per
         tier count. */
      grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
      align-items: start;
    }
    .plan {
      margin-inline: 0;
    }
    /* No "most popular" badge and no emphasised tier: nothing in the repo,
       the landing or the catalogue could source one, and a border that says
       "pick this" is a recommendation. */
    .price {
      margin: 0.5rem 0 0;
    }
    .amount {
      font-size: 2rem;
      font-weight: 700;
      line-height: 1.1;
    }
    .per {
      font-size: 1rem;
      opacity: 0.7;
    }
    .billing,
    .saving,
    .trial,
    .error {
      margin: 0.1rem 0 0.5rem;
    }
    .fx {
      margin: 0.75rem 0.5rem 0;
    }
    .everything {
      margin: 0 0 0.35rem;
    }
    .includes {
      margin: 0 0 0.75rem;
      padding-left: 1.1rem;
    }
    .includes li {
      margin-bottom: 0.3rem;
    }
    /* The "coming" group is visually separated from the included list on
       purpose — school-landing's status="soon" framing, carried here. */
    .coming {
      border-top: 1px solid var(--ion-color-step-150, #e0e0e0);
      padding-top: 0.5rem;
      margin-bottom: 0.75rem;
    }
    .coming-title {
      margin: 0 0 0.2rem;
    }
    .soon {
      margin: 0;
      padding-left: 1.1rem;
    }
    .soon li {
      margin-bottom: 0.2rem;
    }
  `,
})
export class SchoolPlanPickerComponent {
  private readonly checkout = inject(CheckoutService);

  // Decorator inputs writing into signals, NOT the `input()` initializer API:
  // this library's own specs run under bare Vitest, which compiles components
  // JIT, and JIT cannot see a signal input at all (NG0303 — the detection is a
  // build-time transform). Same shape as group-member-picker.component.ts.

  private readonly $spaceIDValue = signal('');
  private readonly $countryIDValue = signal<string | undefined>(undefined);
  private readonly $freeIsCurrentPlanValue = signal(false);

  /** The school being paid for — the entitlement is keyed to it. */
  @Input({ required: true }) set spaceID(value: string) {
    this.$spaceIDValue.set(value || '');
  }

  /**
   * The school's country, which decides the currency the buyer is quoted.
   * Unknown (or a country the catalogue publishes no amount for) falls back to
   * the catalogue's own base currency.
   */
  @Input() set countryID(value: string | undefined) {
    this.$countryIDValue.set(value);
  }

  /**
   * Whether we actually KNOW the school is on Free right now. True in the
   * registration wizard, where the school was created seconds ago and no
   * purchase has been made. False for an existing school: a space's current
   * plan is not readable by this app yet (school-plans-and-billing Problem #4
   * — no `GET` for a space's plan exists), and a card captioned "Your current
   * plan" would be a claim nothing here can check.
   */
  @Input() set freeIsCurrentPlan(value: boolean) {
    this.$freeIsCurrentPlanValue.set(!!value);
  }

  /** Continue on Free. The host decides where that goes. */
  @Output() readonly freeChosen = new EventEmitter<void>();

  protected readonly $freeIsCurrentPlan = this.$freeIsCurrentPlanValue.asReadonly();

  protected readonly freeIncludes = FREE_INCLUDES;
  protected readonly comingLines = PAID_COMING;

  protected readonly $interval = signal<'month' | 'year'>('month');
  protected readonly $busy = signal(false);
  protected readonly $buyingTier = signal('');
  protected readonly $error = signal('');
  protected readonly $errorTier = signal('');
  protected readonly $plansUnavailable = signal(false);
  protected readonly $checkoutOpen = signal(false);
  private readonly $plans = signal<readonly CheckoutPlanFacts[]>([]);

  /** Every tier the catalogue sells, in catalogue order. */
  protected readonly paidTiers = computed(() => tiersFromPlans(this.$plans()));

  /** The currency this buyer is quoted in, from their country. */
  private readonly $preferredCurrency = computed(() =>
    currencyForCountry(this.$countryIDValue()),
  );

  /**
   * The currency actually on screen: the buyer's when the catalogue publishes
   * an amount in it, otherwise the catalogue's own base.
   */
  protected readonly displayCurrency = computed(() => {
    const reference = this.referencePlan();
    return (
      reference ? priceOf(reference, this.$preferredCurrency()).currency : 'usd'
    ).toUpperCase();
  });

  private embedded?: { destroy(): void; mount(location: string | HTMLElement): void };
  private publishableKey = '';

  constructor() {
    this.checkout
      .fetchConfig()
      .then((config) => {
        this.publishableKey = config.publishableKey;
        this.$plans.set(config.plans ?? []);
        if (!config.plans?.length) {
          this.$plansUnavailable.set(true);
        }
      })
      // Not sellable yet (or offline): Free renders alone, honestly.
      .catch(() => this.$plansUnavailable.set(true));
  }

  /** Any paid plan, for the currency and the zero-price Free card. */
  private referencePlan(): CheckoutPlanFacts | undefined {
    const first = this.paidTiers()[0];
    return first?.monthly ?? first?.annual;
  }

  /**
   * Free's seat count — shown only once the catalogue publishes a seat model
   * at all. On a storefront that sells no seats, "1 staff member" beside a
   * paid card that says nothing about staff would read as a difference the
   * catalogue does not actually sell.
   */
  protected freeSeatLine(): string | undefined {
    const catalogueHasSeats = this.paidTiers().some(
      (tier) => tierSeats(tier) !== undefined,
    );
    return catalogueHasSeats ? seatLine(FREE_STAFF_SEATS) : undefined;
  }

  /** Free has no catalogue entry; price it in the currency on screen. */
  protected freePrice(): string {
    const reference = this.referencePlan();
    const currency = reference
      ? priceOf(reference, this.$preferredCurrency()).currency
      : 'usd';
    return formatMoney(0, currency);
  }

  protected includesOf(tier: IPlanTier): readonly string[] {
    return paidTierIncludes(tierSeats(tier));
  }

  /** The plan of this tier for the interval currently selected. */
  protected planOf(tier: IPlanTier): CheckoutPlanFacts | undefined {
    return this.$interval() === 'year' ? tier.annual : tier.monthly;
  }

  protected savingOf(tier: IPlanTier) {
    return annualSavingOf(tier.monthly, tier.annual, this.$preferredCurrency());
  }

  /** A trial to disclose, or undefined — 0 days is not an offer. */
  protected trialDaysOf(tier: IPlanTier): number | undefined {
    const days = tierTrialDays(tier);
    return days && days > 0 ? days : undefined;
  }

  protected price(plan: CheckoutPlanFacts): string {
    const money = priceOf(plan, this.$preferredCurrency());
    return formatMoney(money.amount, money.currency);
  }

  protected money(minorUnits: number, currency: string): string {
    return formatMoney(minorUnits, currency);
  }

  protected currencyOf(plan: CheckoutPlanFacts): string {
    return priceOf(plan, this.$preferredCurrency()).currency.toUpperCase();
  }

  /** `plan pro`, `plan business` — a hook per tier, from the catalogue's id. */
  protected cardClass(tier: IPlanTier): string {
    const segments = tier.key.split('-').filter(Boolean);
    const last = (segments[segments.length - 1] || '').toLowerCase();
    return `plan paid ${last}`.trim();
  }

  protected onIntervalChange(event: Event): void {
    const value = (event as CustomEvent<{ value?: string | number }>).detail?.value;
    this.$interval.set(value === 'year' ? 'year' : 'month');
  }

  protected chooseFree(): void {
    this.freeChosen.emit();
  }

  protected buy(tier: IPlanTier): void {
    const plan = this.planOf(tier);
    const spaceID = this.$spaceIDValue();
    if (!plan || !spaceID || this.$busy()) {
      return;
    }
    this.$busy.set(true);
    this.$buyingTier.set(tier.key);
    this.$error.set('');
    this.$errorTier.set('');
    this.checkout
      .createSession(plan.id, spaceID)
      .then(async (session) => {
        const stripe = await loadStripe(this.publishableKey);
        if (!stripe) {
          throw new Error('Stripe could not be loaded. Please try again.');
        }
        this.$checkoutOpen.set(true);
        const embedded = await stripe.createEmbeddedCheckoutPage({
          clientSecret: session.clientSecret,
        });
        this.embedded = embedded;
        // The mount div exists once $checkoutOpen has rendered.
        setTimeout(() => embedded.mount('#embedded-checkout'));
        this.$busy.set(false);
      })
      .catch((err: unknown) => {
        this.$busy.set(false);
        this.$checkoutOpen.set(false);
        this.$errorTier.set(tier.key);
        this.$error.set(
          err instanceof Error
            ? err.message
            : 'Checkout is unavailable. Please try again.',
        );
      });
  }

  protected closeCheckout(): void {
    this.embedded?.destroy();
    this.embedded = undefined;
    this.$checkoutOpen.set(false);
  }
}
