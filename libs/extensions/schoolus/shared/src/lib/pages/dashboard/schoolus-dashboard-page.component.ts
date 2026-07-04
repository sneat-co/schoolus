import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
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
} from '@ionic/angular/standalone';
import {
  SCHOOLUS_SERVICE,
  schoolusDefaultAcademicYearID,
} from '@sneat/extension-schoolus-contract';
import { SpaceBaseComponent } from '@sneat/space-components';
import { ClassName } from '@sneat/ui';
import { switchMap } from 'rxjs';

// Role dashboard: the space-scoped landing for School Portal. It surfaces the
// headline counts (classes, students, active enrolments) computed live from the
// schoolus graph and quick links into the core MVP flows. Richer role-specific
// dashboards (teacher "today's classes", parent "children at a glance") layer on
// top of these same reads.
@Component({
  selector: 'schoolus-dashboard-page',
  imports: [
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
  providers: [{ provide: ClassName, useValue: 'SchoolusDashboardPageComponent' }],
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
              <ion-card-header><ion-card-title>{{ $classes().length }}</ion-card-title></ion-card-header>
              <ion-card-content>Classes</ion-card-content>
            </ion-card>
          </ion-col>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-header><ion-card-title>{{ $studentCount() }}</ion-card-title></ion-card-header>
              <ion-card-content>Students</ion-card-content>
            </ion-card>
          </ion-col>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-header><ion-card-title>{{ $enrolments().length }}</ion-card-title></ion-card-header>
              <ion-card-content>Enrolments</ion-card-content>
            </ion-card>
          </ion-col>
          <ion-col size="6" size-md="3">
            <ion-card>
              <ion-card-header><ion-card-title>{{ $academicYear() }}</ion-card-title></ion-card-header>
              <ion-card-content>School</ion-card-content>
            </ion-card>
          </ion-col>
        </ion-row>
      </ion-grid>

      <ion-button expand="block" fill="solid" [routerLink]="spacePageUrl('classes')">
        <ion-icon name="easel-outline" slot="start" /> Classes
      </ion-button>
      <ion-button expand="block" fill="outline" [routerLink]="spacePageUrl('people')">
        <ion-icon name="people-outline" slot="start" /> People
      </ion-button>
      <ion-button expand="block" fill="outline" [routerLink]="spacePageUrl('classes/new')">
        <ion-icon name="add-outline" slot="start" /> New class
      </ion-button>
    </ion-content>
  `,
})
export class SchoolusDashboardPageComponent extends SpaceBaseComponent {
  private readonly service = inject(SCHOOLUS_SERVICE);

  protected readonly $classes = toSignal(
    this.spaceChanged$.pipe(switchMap((space) => this.service.watchClasses(space))),
    { initialValue: [] },
  );

  protected readonly $enrolments = toSignal(
    this.spaceChanged$.pipe(switchMap((space) => this.service.watchEnrolments(space))),
    { initialValue: [] },
  );

  protected readonly $studentCount = computed(
    () => new Set(this.$enrolments().map((e) => e.studentContactID)).size,
  );

  protected readonly $academicYear = computed(
    () => this.$space().brief?.title ?? schoolusDefaultAcademicYearID,
  );
}
