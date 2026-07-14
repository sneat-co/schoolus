import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

// Minimal space-scoped landing page for the schoolus (School Portal) extension.
// It is the first buildable scaffold: it renders the portal title and a
// placeholder "Classes" heading. Richer School Portal pages (classes,
// timetable, attendance, grades) will replace/extend this as the MVP lands.
@Component({
  selector: 'schoolus-space-home-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonMenuButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>School Portal</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <h1>School Portal</h1>
      <h2>Classes</h2>
    </ion-content>
  `,
})
export class SchoolusSpaceHomePageComponent {}
