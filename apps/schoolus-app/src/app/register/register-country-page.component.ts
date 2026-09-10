import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { CountryInputComponent } from '@sneat/components';
import {
  IRegistrationDraft,
  loadRegistrationDraft,
  saveRegistrationDraft,
} from './registration-draft.service';

/**
 * Step 2 of registration: where the school is.
 *
 * Its own step by founder direction, 2026-09-10: "country selection should be
 * separate step. I see the appeal to use country as button for next step but
 * it's confusing." On the old start screen the selector expanded a searchable
 * list in place, directly above Continue, so picking a country and leaving the
 * page looked like one control.
 *
 * Still UNGUARDED, like every step before the commit point — the visitor is
 * filling a form, not using an account. A deep link with no draft has nothing
 * to attach a country to, so it restarts.
 */
@Component({
  selector: 'schoolus-register-country-page',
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
    CountryInputComponent,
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
        @if (draft; as d) {
          <ion-card>
            <ion-card-header>
              <p class="step"><ion-note>Step 2 of 3</ion-note></p>
              <ion-card-title>Where is {{ d.title }}?</ion-card-title>
              <ion-card-subtitle>
                Your country sets the school's time zone and date format.
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <!-- The shared country selector (searchable). It lazy-loads
                   assets/data/countries.json, shipped in public/, and renders
                   its own retry if that fetch fails.

                   Capped and scrollable: unfiltered it lists 245 countries
                   inline, which pushed Back and Skip below the fold — a step
                   whose only escape hatches need scrolling past every country
                   on earth is a trap. Once a country is picked the control
                   collapses to a compact dropdown and the cap is moot. -->
              <div class="country-scroll">
                <sneat-country-input
                  label="Country"
                  [countryID]="countryID()"
                  (countryIDChange)="onCountryChanged($event)"
                />
              </div>

              <ion-button
                class="continue"
                expand="block"
                [disabled]="!countryID()"
                (click)="continueToSignIn()"
              >
                Continue
              </ion-button>
              <ion-button class="back" expand="block" fill="clear" size="small" (click)="back()">
                ← Back
              </ion-button>
              <!-- Never trap the funnel on one optional field: the backend
                   takes countryID as optional, and a visitor whose country
                   list failed to load must still be able to reach their
                   school. -->
              <p class="ion-text-center">
                <ion-button class="skip" fill="clear" size="small" color="medium" (click)="skip()">
                  Skip for now
                </ion-button>
              </p>
            </ion-card-content>
          </ion-card>
        }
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
    .step {
      margin: 0 0 0.25rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      font-size: 0.7rem;
    }
    .country-scroll {
      max-height: 50vh;
      overflow-y: auto;
    }
  `,
})
export class RegisterCountryPageComponent {
  private readonly router = inject(Router);

  protected readonly draft: IRegistrationDraft | undefined = loadRegistrationDraft();
  protected readonly countryID = signal(this.draft?.countryID ?? '');

  constructor() {
    if (!this.draft) {
      void this.router.navigate(['/register/start'], { replaceUrl: true });
    }
  }

  protected onCountryChanged(countryID: string): void {
    this.countryID.set(countryID);
  }

  /**
   * Writes the country into the draft. Called on the way forward AND on the way
   * back: a visitor who picks a country, steps back to fix the school's name,
   * then comes forward again must find their country still chosen.
   */
  private persist(): void {
    const draft = this.draft;
    if (!draft) {
      return;
    }
    saveRegistrationDraft({
      ...draft,
      countryID: this.countryID().trim().toUpperCase(),
    });
  }

  protected continueToSignIn(): void {
    if (!this.countryID()) {
      return;
    }
    this.persist();
    void this.router.navigate(['/register/sign-in']);
  }

  protected skip(): void {
    this.persist();
    void this.router.navigate(['/register/sign-in']);
  }

  protected back(): void {
    this.persist();
    void this.router.navigate(['/register/start']);
  }
}
