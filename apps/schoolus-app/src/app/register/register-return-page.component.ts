import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { CheckoutService, tierNameOfPlanID } from '@sneat/extension-schoolus-ui';
import { loadRegisteredResult } from './registration-draft.service';

/**
 * Stripe returns the payer here after embedded checkout (the storefront's
 * ReturnURL in the paymentus catalogue). The session is verified server-side
 * — the provisioner acts on the webhook, never on this page — so this page
 * only REPORTS: paid, open, or failed-to-verify, and hands the operator on to
 * onboarding either way.
 */
@Component({
  selector: 'schoolus-register-return-page',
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
        <ion-card>
          @if (state() === 'checking') {
            <ion-card-content>
              <ion-spinner name="dots" /> Confirming your payment…
            </ion-card-content>
          } @else if (state() === 'paid') {
            <ion-card-header>
              <!-- The plan the payer ACTUALLY bought, from the verified
                   session's own metadata — never a hardcoded tier name. -->
              <ion-card-title>
                @if (planName(); as plan) {
                  🎉 {{ plan }} is active
                } @else {
                  🎉 Your subscription is active
                }
              </ion-card-title>
              <!-- Only promise a receipt when the session names the address it
                   would go to. The old copy claimed one unconditionally. -->
              <ion-card-subtitle>
                @if (receiptEmail(); as email) {
                  Thank you — Stripe is emailing your receipt to {{ email }}
                } @else {
                  Thank you — your payment is confirmed
                }
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <ion-button expand="block" (click)="continueToWelcome()">Continue</ion-button>
            </ion-card-content>
          } @else {
            <ion-card-header>
              <ion-card-title>Payment not confirmed</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <p><ion-note>{{ detail() }}</ion-note></p>
              <ion-button expand="block" fill="outline" (click)="backToPlans()">Back to plans</ion-button>
              <ion-button expand="block" fill="clear" (click)="continueToWelcome()">
                Continue with Free for now
              </ion-button>
            </ion-card-content>
          }
        </ion-card>
      </div>
    </ion-content>
  `,
  styles: `
    .focused {
      max-width: 36rem;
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
  `,
})
export class RegisterReturnPageComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly checkout = inject(CheckoutService);

  protected readonly state = signal<'checking' | 'paid' | 'not-paid'>('checking');
  protected readonly detail = signal('');
  /** Empty unless the verified session actually carries a customer email. */
  protected readonly receiptEmail = signal('');
  /**
   * The tier that was bought, from the verified session's `plan` metadata.
   *
   * Empty when the session carries no plan id — a payer is then told their
   * subscription is active, which is what the session status actually proves,
   * rather than being named a tier nobody read back. The page used to render a
   * literal "🎉 Business is active" for every purchase, which under a
   * two-paid-tier catalogue tells a Pro buyer they bought something else.
   */
  protected readonly planName = signal('');

  constructor() {
    const params = this.route.snapshot.queryParamMap;
    const sessionId = params.get('session_id');
    if (!sessionId) {
      this.state.set('not-paid');
      this.detail.set('No checkout session to confirm.');
      return;
    }
    this.checkout
      .sessionStatus(sessionId, params.get('mode') ?? undefined)
      .then((status) => {
        if (status.status === 'complete' || status.status === 'paid') {
          this.receiptEmail.set(status.customerEmail || '');
          this.planName.set(tierNameOfPlanID(status.plan) ?? '');
          this.state.set('paid');
        } else {
          this.state.set('not-paid');
          this.detail.set(`Stripe reports the session as "${status.status}". You have not been charged.`);
        }
      })
      .catch((err: unknown) => {
        this.state.set('not-paid');
        this.detail.set(err instanceof Error ? err.message : 'Could not verify the session.');
      });
  }

  protected backToPlans(): void {
    void this.router.navigate(['/register/plan'], { replaceUrl: true });
  }

  protected continueToWelcome(): void {
    const registered = loadRegisteredResult();
    void this.router.navigate([registered ? '/register/welcome' : '/register/start'], {
      replaceUrl: true,
    });
  }
}
