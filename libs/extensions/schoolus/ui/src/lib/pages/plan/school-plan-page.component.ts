import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { SchoolPlanPickerComponent } from '../../plans/school-plan-picker.component';

/**
 * The plan page for a school that ALREADY EXISTS —
 * `space/:spaceType/:spaceID/plan`, school-plans-and-billing
 * REQ:plan-page-for-existing-school.
 *
 * The registration wizard's own plan step reads the school it just created out
 * of `sessionStorage` (`loadRegisteredResult()`), which is empty for anyone who
 * closed the browser, and names no space at all for an owner with more than
 * one school. This page addresses the school by its `:spaceID` route param
 * instead, and CREATES NOTHING: an owner who lands here already has the school
 * the cards will bill for.
 *
 * The cards are the same `SchoolPlanPickerComponent` the wizard shows, so the
 * two screens cannot drift on the copy the honesty REQs bind.
 *
 * NO CURRENT-PLAN CLAIM, deliberately. AC:existing-school-can-upgrade asks for
 * the school's actual current plan on this page, and this app cannot read it:
 * the plan a purchase provisions is written to
 * `spaces/{spaceID}/ext/chatwright/plan/current` by the checkout webhook
 * (chatwright's `plans` package, the shared store every product provisions
 * through) and there is no `GET` for it — school-plans-and-billing Problem #4
 * enumerates every route the checkout module exposes and none takes a spaceID.
 * `ISpaceDbo`/`ISpaceBrief` (@sneat/dto) carry no plan field either, so the
 * space document this page already reads cannot answer it. Rather than print
 * "Free" and be wrong for every school that has paid, the page claims nothing
 * — the Free card drops its "Your current plan" caption here. Task 8 of the
 * Feature (a plan `GET` in sneat-go) is what closes this; the seam is
 * `SchoolPlanPickerComponent`'s `freeIsCurrentPlan` input.
 */
@Component({
  selector: 'schoolus-school-plan-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SpaceServiceModule,
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonMenuButton,
    IonNote,
    IonTitle,
    IonToolbar,
    SchoolPlanPickerComponent,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolPlanPageComponent' },
    SpaceComponentBaseParams,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="light">
        <ion-buttons slot="start">
          <ion-back-button [text]="null" [defaultHref]="$defaultBackUrl()" />
        </ion-buttons>
        <ion-title>💳 Plan</ion-title>
        <ion-buttons slot="end">
          <ion-menu-button menu="mainMenu" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="focused">
        <header class="intro">
          <h1>Choose a plan</h1>
          <p>
            <ion-note>
              For {{ $schoolTitle() }}. Your school keeps everything it has today
              — a paid plan adds to it.
            </ion-note>
          </p>
        </header>

        @if ($spaceID(); as spaceID) {
          <schoolus-plan-picker
            [spaceID]="spaceID"
            [countryID]="$countryID()"
            (freeChosen)="backToSchool()"
          />
        }
      </div>
    </ion-content>
  `,
  styles: `
    .focused {
      max-width: 64rem;
      margin: 0 auto;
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
export class SchoolPlanPageComponent extends SpaceBaseComponent {
  private readonly router = inject(Router);

  protected readonly $schoolTitle = computed(
    () => this.$space().brief?.title || 'your school',
  );

  /**
   * The school's own country decides which currency the cards quote — the
   * space document carries it (`ISpaceDbo.countryID`), so an existing school
   * gets the same treatment the wizard's draft country gives a new one.
   */
  protected readonly $countryID = computed(() => this.$space().dbo?.countryID);

  /** Staying on Free is not a dead end: it goes back to the school. */
  protected backToSchool(): void {
    void this.router.navigateByUrl(this.spacePageUrl('home'));
  }
}
