import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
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
import '../../schoolus-reads';

// Classes list: every class in the school, read live from Firestore.
// Tapping a class opens its roster; the header action creates a new class.
@Component({
  selector: 'schoolus-classes-page',
  imports: [
    SpaceServiceModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolusClassesPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button [defaultHref]="spacePageUrl('home')" />
        </ion-buttons>
        <ion-title>Classes</ion-title>
        <ion-buttons slot="end">
          <ion-button [routerLink]="spacePageUrl('classes/new')">
            <ion-icon name="add-outline" slot="icon-only" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-list>
        @for (c of $classes(); track c.id) {
          <ion-item [routerLink]="spacePageUrl('class/' + c.id)" button>
            <ion-icon name="easel-outline" slot="start" />
            <ion-label>
              {{ c.title }}
              @if (c.subjectID) {
                <ion-note> · {{ c.subjectID }}</ion-note>
              }
            </ion-label>
            <ion-note slot="end">{{ c.status ?? 'active' }}</ion-note>
          </ion-item>
        } @empty {
          <ion-item lines="none">
            <ion-label class="ion-text-wrap">
              No classes yet. Use the + button to create your first class.
            </ion-label>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class SchoolusClassesPageComponent extends SpaceBaseComponent {
  private readonly service = inject(SCHOOLUS_SERVICE);

  protected readonly $classes = toSignal(
    this.spaceChanged$.pipe(
      switchMap((space) => this.service.watchClasses(space)),
    ),
    { initialValue: [] },
  );
}
