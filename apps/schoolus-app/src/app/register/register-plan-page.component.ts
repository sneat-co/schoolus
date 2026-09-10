import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SchoolPlanPickerComponent } from '@sneat/extension-schoolus-ui';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonNote } from '@ionic/angular/ion-note';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { loadRegisteredResult, loadRegistrationDraft } from './registration-draft.service';

/**
 * Step 4 of registration: the plan — deliberately AFTER the school exists.
 *
 * The checkout rail requires a SpaceID on the entitlement, so plan selection
 * cannot precede creation; and keeping it out of the form keeps the funnel
 * measurable. Registered-but-unpaid is a fully valid state, so this step is
 * skippable by construction: Free is simply what you already are.
 *
 * The cards themselves are `SchoolPlanPickerComponent`, shared verbatim with
 * `space/:spaceType/:spaceID/plan` (the upgrade route an already-registered
 * school uses). This page's whole job is the wizard's own context: which
 * school was just created, which country its owner gave, and where "Continue
 * with Free" goes next — all of it from the wizard's sessionStorage draft,
 * which exists only inside this flow.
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
    IonNote,
    SchoolPlanPickerComponent,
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
        <header class="intro">
          <h1>Choose a plan</h1>
          <p>
            <ion-note>
              {{ schoolTitle() }} is registered and running on Free right now.
            </ion-note>
          </p>
        </header>

        @if (spaceID(); as spaceID) {
          <schoolus-plan-picker
            [spaceID]="spaceID"
            [countryID]="countryID()"
            [freeIsCurrentPlan]="true"
            (freeChosen)="continueToWelcome()"
          />
        }
      </div>
    </ion-content>
  `,
  styles: `
    .focused {
      /* Wider than the wizard's other steps: three plan cards abreast. */
      max-width: 64rem;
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
  `,
})
export class RegisterPlanPageComponent {
  private readonly router = inject(Router);

  private readonly registered = loadRegisteredResult();

  /**
   * The country the visitor gave on step 2 — it decides which currency the
   * cards quote. Still readable here: the draft is cleared only on the welcome
   * screen.
   */
  protected readonly countryID = signal(loadRegistrationDraft()?.countryID || '');

  protected readonly schoolTitle = signal(this.registered?.title ?? 'Your school');
  protected readonly spaceID = signal(this.registered?.spaceID ?? '');

  constructor() {
    // A deep link with nothing registered has no plan to pick.
    if (!this.registered) {
      void this.router.navigate(['/register/start'], { replaceUrl: true });
    }
  }

  protected continueToWelcome(): void {
    void this.router.navigate(['/register/welcome'], { replaceUrl: true });
  }
}
