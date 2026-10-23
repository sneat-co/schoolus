import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonMenuButton,
  IonRow,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { SCHOOLUS_SERVICE } from '@sneat/extension-schoolus-contract';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { switchMap } from 'rxjs';
import { schoolusDefaultAcademicYearID } from '../../schoolus-reads';

// Role dashboard: headline counts (classes, students, active enrolments)
// computed live from the schoolus graph, plus quick links into classes and
// the people surfaces. It is its own route — the school overview at `home`
// stays a navigation page and does not render counts.
@Component({
  selector: 'schoolus-dashboard-page',
  imports: [
    SpaceServiceModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonMenuButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonGrid,
    IonRow,
    IonCol,
    IonButton,
    IonIcon,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolusDashboardPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>School Portal</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-grid>
        <ion-row>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-header>
                <ion-card-title>{{ $classes().length }}</ion-card-title>
              </ion-card-header>
              <ion-card-content>Classes</ion-card-content>
            </ion-card>
          </ion-col>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-header>
                <ion-card-title>{{ $studentCount() }}</ion-card-title>
              </ion-card-header>
              <ion-card-content>Students</ion-card-content>
            </ion-card>
          </ion-col>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-header>
                <ion-card-title>{{ $enrolments().length }}</ion-card-title>
              </ion-card-header>
              <ion-card-content>Enrolments</ion-card-content>
            </ion-card>
          </ion-col>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-header>
                <ion-card-title>{{ $academicYear() }}</ion-card-title>
              </ion-card-header>
              <ion-card-content>School</ion-card-content>
            </ion-card>
          </ion-col>
        </ion-row>
      </ion-grid>

      <ion-button
        expand="block"
        fill="solid"
        [routerLink]="spacePageUrl('classes')"
      >
        <ion-icon name="easel-outline" slot="start" /> Classes
      </ion-button>
      <ion-button
        expand="block"
        fill="outline"
        [routerLink]="spacePageUrl('classes/new')"
      >
        <ion-icon name="add-outline" slot="start" /> New class
      </ion-button>
      <ion-button
        expand="block"
        fill="outline"
        [routerLink]="spacePageUrl('students')"
      >
        <ion-icon name="people-outline" slot="start" /> Students
      </ion-button>
      <ion-button
        expand="block"
        fill="outline"
        [routerLink]="spacePageUrl('teachers')"
      >
        <ion-icon name="school-outline" slot="start" /> Teachers
      </ion-button>
      <ion-button
        expand="block"
        fill="outline"
        [routerLink]="spacePageUrl('parents')"
      >
        <ion-icon name="person-circle-outline" slot="start" /> Parents
      </ion-button>
    </ion-content>
  `,
})
export class SchoolusDashboardPageComponent extends SpaceBaseComponent {
  private readonly service = inject(SCHOOLUS_SERVICE);

  protected readonly $classes = toSignal(
    this.spaceChanged$.pipe(
      switchMap((space) => this.service.watchClasses(space)),
    ),
    { initialValue: [] },
  );

  protected readonly $enrolments = toSignal(
    this.spaceChanged$.pipe(
      switchMap((space) => this.service.watchEnrolments(space)),
    ),
    { initialValue: [] },
  );

  protected readonly $studentCount = computed(
    () => new Set(this.$enrolments().map((e) => e.studentContactID)).size,
  );

  protected readonly $academicYear = computed(
    () => this.$space().brief?.title ?? schoolusDefaultAcademicYearID,
  );
}
