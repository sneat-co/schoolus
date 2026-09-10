import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonCard } from '@ionic/angular/ion-card';
import { IonCardContent } from '@ionic/angular/ion-card-content';
import { IonCardHeader } from '@ionic/angular/ion-card-header';
import { IonCardSubtitle } from '@ionic/angular/ion-card-subtitle';
import { IonCardTitle } from '@ionic/angular/ion-card-title';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonNote } from '@ionic/angular/ion-note';
import { IonSegment } from '@ionic/angular/ion-segment';
import { IonSegmentButton } from '@ionic/angular/ion-segment-button';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { loadStripe } from '@stripe/stripe-js';
import { CheckoutPlanFacts, CheckoutService } from './checkout.service';
import { BUSINESS_ADDS, FREE_INCLUDES } from './plan-features';
import { loadRegisteredResult, loadRegistrationDraft } from './registration-draft.service';

/** A saving, computed from the catalogue rather than asserted. */
export interface IAnnualSaving {
  /** Minor units saved over a year by paying annually. */
  readonly amount: number;
  readonly percent: number;
  readonly currency: string;
}

/**
 * Money, in the currency the catalogue actually names.
 *
 * Exported for the wizard spec: the arithmetic below (minor units, whole-unit
 * trimming, a non-crashing fallback for a currency code `Intl` rejects) is the
 * part worth testing, and it must not need a rendered component to reach.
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
 * The saving from paying yearly, derived from the two catalogue amounts.
 * Returns undefined when there is nothing honest to claim: no annual plan, a
 * currency mismatch between the two, or an annual price that does not actually
 * save anything.
 */
export function annualSavingOf(
  monthly?: CheckoutPlanFacts,
  annual?: CheckoutPlanFacts,
): IAnnualSaving | undefined {
  if (!monthly || !annual) {
    return undefined;
  }
  if (monthly.currency.toUpperCase() !== annual.currency.toUpperCase()) {
    return undefined;
  }
  const yearAtMonthlyRate = monthly.amount * 12;
  const saved = yearAtMonthlyRate - annual.amount;
  if (saved <= 0) {
    return undefined;
  }
  return {
    amount: saved,
    percent: Math.round((saved / yearAtMonthlyRate) * 100),
    currency: annual.currency,
  };
}

/**
 * Step 4 of registration: the plan — deliberately AFTER the school exists.
 *
 * The checkout rail requires a SpaceID on the entitlement, so plan selection
 * cannot precede creation; and keeping it out of the form keeps the funnel
 * measurable. Registered-but-unpaid is a fully valid state, so this step is
 * skippable by construction: Free is simply what you already are.
 *
 * Rebuilt 2026-09-10 on founder direction: "'Continue with Free' is outside of
 * free card. Should be in the card. And cards should show what they include
 * and how they different… The pricing details should be below monthly/yearly
 * tabs. The plan details above tabs probably." So each card now owns its own
 * call to action, and inside the Business card the order is details → tabs →
 * price.
 *
 * Two honesty rules govern this page:
 *
 *  1. **Feature lines come from `plan-features.ts` only**, which names a source
 *     for each. `BUSINESS_ADDS` is empty because no authoritative Free-vs-
 *     Business difference exists yet, so the card says exactly that rather than
 *     inventing benefits.
 *  2. **The price names its currency.** The catalogue publishes one USD amount
 *     per plan and takes no country parameter, yet embedded Checkout charged
 *     €15.00 to an Irish buyer on 2026-09-10. The page can therefore state the
 *     catalogue's own currency, and must warn — not guess — about the local
 *     currency Stripe may present instead.
 *
 * If the storefront is not sellable yet (catalogue not bootstrapped for this
 * mode), only Free renders — honestly, with no dead buy button.
 */
@Component({
  selector: 'schoolus-register-plan-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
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
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <a class="wordmark" href="https://school-portal.app">School<span>Portal</span></a>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button fill="clear" size="small" href="https://school-portal.app">
            Back to site
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="focused">
        @if (checkoutOpen()) {
          <!-- Stripe mounts its embedded form here. -->
          <div id="embedded-checkout"></div>
          <ion-button expand="block" fill="clear" size="small" (click)="closeCheckout()">
            ← Back to plans
          </ion-button>
        } @else {
          <header class="intro">
            <h1>Choose a plan</h1>
            <p>
              <ion-note>
                {{ schoolTitle() }} is registered and running on Free right now.
              </ion-note>
            </p>
          </header>

          <div class="plans">
            <!-- FREE. Its own button lives inside it. -->
            <ion-card class="plan free">
              <ion-card-header>
                <ion-card-title>Free</ion-card-title>
                <ion-card-subtitle>Your current plan</ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <p class="price"><span class="amount">{{ freePrice() }}</span></p>
                <p class="billing"><ion-note>Nothing to pay, ever</ion-note></p>
                <ul class="includes">
                  @for (line of freeIncludes; track line) {
                    <li>{{ line }}</li>
                  }
                </ul>
                <ion-button expand="block" fill="outline" (click)="continueToWelcome()">
                  Continue with Free
                </ion-button>
              </ion-card-content>
            </ion-card>

            <!-- BUSINESS. Details above the tabs, price below them, button inside. -->
            @if (monthly(); as m) {
              <ion-card class="plan business">
                <ion-card-header>
                  <ion-card-title>Business</ion-card-title>
                  <ion-card-subtitle>Paid plan</ion-card-subtitle>
                </ion-card-header>
                <ion-card-content>
                  <!-- 1. What it includes. -->
                  <p class="everything"><strong>Everything in Free</strong></p>
                  @if (businessAdds.length) {
                    <ul class="includes">
                      @for (line of businessAdds; track line) {
                        <li>{{ line }}</li>
                      }
                    </ul>
                  } @else {
                    <p>
                      <ion-note>
                        No capability is limited to Business today — the two plans
                        differ only in price. Business-only features will be listed
                        here when they ship.
                      </ion-note>
                    </p>
                  }

                  <!-- 2. The billing period. -->
                  <ion-segment [value]="interval()" (ionChange)="onIntervalChange($event)">
                    <ion-segment-button value="month">Monthly</ion-segment-button>
                    @if (annual()) {
                      <ion-segment-button value="year">Annual</ion-segment-button>
                    }
                  </ion-segment>

                  <!-- 3. The price for that period. -->
                  @if (selectedPlan(); as p) {
                    <p class="price">
                      <span class="amount">{{ price(p) }}</span>
                      <span class="per">{{ p.interval === 'year' ? '/year' : '/month' }}</span>
                    </p>
                    <p class="billing">
                      <ion-note>
                        Billed {{ p.interval === 'year' ? 'yearly' : 'monthly' }} in
                        {{ currencyCode(p) }}
                      </ion-note>
                    </p>
                    @if (interval() === 'year' && annualSaving(); as saving) {
                      <p class="saving">
                        <ion-note color="success">
                          Save {{ money(saving.amount, saving.currency) }} a year
                          ({{ saving.percent }}%) versus {{ price(m) }}/month
                        </ion-note>
                      </p>
                    }
                    @if (mayBeConverted()) {
                      <p class="fx">
                        <ion-note>
                          Prices are set in {{ currencyCode(p) }}. If your card is
                          issued in another currency, Stripe shows and charges the
                          local equivalent — check the exact amount on the payment
                          step before you pay.
                        </ion-note>
                      </p>
                    }
                  }

                  @if (error(); as message) {
                    <p><ion-note color="danger">{{ message }}</ion-note></p>
                  }
                  <ion-button expand="block" [disabled]="busy()" (click)="buy()">
                    @if (busy()) {
                      <ion-spinner name="dots" />
                    } @else {
                      Continue with Business
                    }
                  </ion-button>
                </ion-card-content>
              </ion-card>
            } @else if (plansUnavailable()) {
              <ion-card class="plan">
                <ion-card-content>
                  <ion-note>
                    Paid plans are being set up — you are on Free and can upgrade
                    any time.
                  </ion-note>
                </ion-card-content>
              </ion-card>
            }
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: `
    .focused {
      max-width: 56rem;
      margin: 0 auto;
      padding-top: 1.5rem;
    }
    .wordmark {
      color: var(--ion-text-color);
      text-decoration: none;
      font-weight: 700;
    }
    .wordmark span {
      color: var(--ion-color-primary);
    }
    .intro {
      padding: 0 0.5rem;
    }
    .intro h1 {
      margin: 0;
      font-size: 1.4rem;
    }
    .intro p {
      margin: 0.15rem 0 0.5rem;
    }
    .plans {
      display: grid;
      gap: 0.5rem;
    }
    /* Two abreast as soon as there is room; stacked and full-width below that,
       Free first, so a phone never scrolls past an empty column. */
    @media (min-width: 820px) {
      .plans {
        grid-template-columns: 1fr 1fr;
        align-items: start;
      }
    }
    .plan {
      margin-inline: 0;
    }
    /* Weight, not a claim: Business is emphasised visually while Free keeps a
       full-width button of its own. No "most popular" badge — nothing in the
       repo, the landing or the catalogue could support one. */
    .business {
      border: 2px solid var(--ion-color-primary);
    }
    .price {
      margin: 0.25rem 0 0;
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
    .fx {
      margin: 0.1rem 0 0.5rem;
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
  `,
})
export class RegisterPlanPageComponent {
  private readonly router = inject(Router);
  private readonly checkout = inject(CheckoutService);

  protected readonly freeIncludes = FREE_INCLUDES;
  protected readonly businessAdds = BUSINESS_ADDS;

  protected readonly interval = signal<'month' | 'year'>('month');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly plansUnavailable = signal(false);
  protected readonly monthly = signal<CheckoutPlanFacts | undefined>(undefined);
  protected readonly annual = signal<CheckoutPlanFacts | undefined>(undefined);
  protected readonly checkoutOpen = signal(false);

  private readonly registered = loadRegisteredResult();
  /**
   * The country the visitor gave on step 2. Still readable here: the draft is
   * cleared only on the welcome screen.
   */
  private readonly draftCountryID = (loadRegistrationDraft()?.countryID || '').toUpperCase();

  protected readonly schoolTitle = signal(this.registered?.title ?? 'Your school');

  protected readonly selectedPlan = computed(() =>
    this.interval() === 'year' ? this.annual() : this.monthly(),
  );

  protected readonly annualSaving = computed(() =>
    annualSavingOf(this.monthly(), this.annual()),
  );

  /**
   * Whether the amount on screen may not be the currency the visitor is
   * charged. The catalogue publishes USD and accepts no country parameter, but
   * embedded Checkout presented EUR to an Irish buyer — so for anyone outside
   * the United States this page can only warn, never state, the local figure.
   * An unknown country (step 2 skipped) warns too: silence would be the guess.
   */
  protected readonly mayBeConverted = computed(() => {
    const plan = this.selectedPlan();
    return (
      !!plan && plan.currency.toUpperCase() === 'USD' && this.draftCountryID !== 'US'
    );
  });

  private embedded?: { destroy(): void; mount(location: string | HTMLElement): void };
  private publishableKey = '';

  constructor() {
    // A deep link with nothing registered has no plan to pick.
    if (!this.registered) {
      void this.router.navigate(['/register/start'], { replaceUrl: true });
      return;
    }
    this.checkout
      .fetchConfig()
      .then((config) => {
        this.publishableKey = config.publishableKey;
        this.monthly.set(config.plans.find((p) => p.interval === 'month'));
        this.annual.set(config.plans.find((p) => p.interval === 'year'));
        if (!config.plans.length) {
          this.plansUnavailable.set(true);
        }
      })
      // Not sellable yet (or offline): Free renders alone, honestly.
      .catch(() => this.plansUnavailable.set(true));
  }

  /** Free has no catalogue entry; price it in the paid plan's currency. */
  protected freePrice(): string {
    const reference = this.monthly() ?? this.annual();
    return formatMoney(0, reference?.currency ?? 'usd');
  }

  protected price(plan: CheckoutPlanFacts): string {
    return formatMoney(plan.amount, plan.currency);
  }

  protected money(minorUnits: number, currency: string): string {
    return formatMoney(minorUnits, currency);
  }

  protected currencyCode(plan: CheckoutPlanFacts): string {
    return (plan.currency || 'usd').toUpperCase();
  }

  protected onIntervalChange(event: Event): void {
    const value = (event as CustomEvent<{ value?: string | number }>).detail?.value;
    this.interval.set(value === 'year' ? 'year' : 'month');
  }

  protected buy(): void {
    const plan = this.selectedPlan();
    const registered = this.registered;
    if (!plan || !registered || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.checkout
      .createSession(plan.id, registered.spaceID)
      .then(async (session) => {
        const stripe = await loadStripe(this.publishableKey);
        if (!stripe) {
          throw new Error('Stripe could not be loaded. Please try again.');
        }
        this.checkoutOpen.set(true);
        const embedded = await stripe.createEmbeddedCheckoutPage({
          clientSecret: session.clientSecret,
        });
        this.embedded = embedded;
        // The mount div exists once checkoutOpen has rendered.
        setTimeout(() => embedded.mount('#embedded-checkout'));
        this.busy.set(false);
      })
      .catch((err: unknown) => {
        this.busy.set(false);
        this.checkoutOpen.set(false);
        this.error.set(err instanceof Error ? err.message : 'Checkout is unavailable. Please try again.');
      });
  }

  protected closeCheckout(): void {
    this.embedded?.destroy();
    this.embedded = undefined;
    this.checkoutOpen.set(false);
  }

  protected continueToWelcome(): void {
    void this.router.navigate(['/register/welcome'], { replaceUrl: true });
  }
}
