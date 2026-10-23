import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonSkeletonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { schoolMenuItems } from '../../school-menu-items';

// The school's overview: the way in to each of the five surfaces and to the
// plan page, plus the menu items again as a card below the `lg` breakpoint,
// where the split pane collapses and the side menu hides behind the burger.
//
// Deliberately NO counts, charts or summary tiles. A "0 unpaid fees" tile would
// be the same dishonesty this tree is correcting on the landing page: a count
// of a capability that does not exist reads as data, not as absence.
@Component({
  selector: 'schoolus-space-home-page',
  imports: [
    SpaceServiceModule,
    RouterLink,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonMenuButton,
    IonSkeletonText,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolusSpaceHomePageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar color="light">
        <ion-buttons slot="start">
          <ion-menu-button menu="mainMenu" />
        </ion-buttons>
        <ion-title>🏫 {{ $space().brief?.title || 'School Portal' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-card class="last-child-no-border">
        <ion-item color="divider" lines="full">
          <ion-label color="medium">Your school</ion-label>
        </ion-item>
        @if ($space().brief?.title) {
          @for (item of menuItems; track item.path) {
            <ion-item
              tappable
              [routerLink]="spacePageUrl(item.path)"
              routerDirection="root"
              detail="true"
            >
              <ion-icon [name]="item.icon" slot="start" />
              <ion-label>{{ item.title }}</ion-label>
            </ion-item>
          }
        } @else {
          <ion-item lines="none">
            <ion-skeleton-text [animated]="true" style="width: 60%" />
          </ion-item>
        }
      </ion-card>

      <!-- Classes, roster and attendance. Their own card, outside
           schoolMenuItems (that array stays the five navigational surfaces).
           No counts here — those live on the dashboard. -->
      <ion-card class="last-child-no-border">
        <ion-item color="divider" lines="full">
          <ion-label color="medium">Classes</ion-label>
        </ion-item>
        <ion-item
          tappable
          [routerLink]="spacePageUrl('dashboard')"
          routerDirection="root"
          detail="true"
        >
          <ion-icon name="school-outline" slot="start" />
          <ion-label>Dashboard</ion-label>
        </ion-item>
        <ion-item
          tappable
          [routerLink]="spacePageUrl('classes')"
          routerDirection="root"
          detail="true"
        >
          <ion-icon name="easel-outline" slot="start" />
          <ion-label>Classes</ion-label>
        </ion-item>
      </ion-card>

      <!-- The way to a paid plan, from the school's own home screen
           (school-plans-and-billing REQ:upgrade-entry-point-on-school-home).
           Its own card, deliberately outside schoolMenuItems: that array is
           the school's five navigational surfaces and is asserted
           item-for-item by school-menu-items.spec.ts. Rendered
           unconditionally — the plan page addresses the school by its route
           param, so it works before the space brief has loaded. -->
      <ion-card class="last-child-no-border">
        <ion-item color="divider" lines="full">
          <ion-label color="medium">Plan</ion-label>
        </ion-item>
        <ion-item
          tappable
          class="upgrade"
          [routerLink]="spacePageUrl('plan')"
          routerDirection="root"
          detail="true"
        >
          <ion-icon name="rocket-outline" slot="start" />
          <ion-label>
            <h2>Upgrade</h2>
            <p>See what the paid plans include</p>
          </ion-label>
        </ion-item>
      </ion-card>

      <!-- The side menu's items, as a card — only below the lg breakpoint,
           where the split pane collapses and the side menu is behind the
           burger. Same array, so the two can never disagree. -->
      <ion-card class="ion-hide-lg-up last-child-no-border">
        <ion-item color="divider" lines="full">
          <ion-label color="medium">Menu</ion-label>
        </ion-item>
        @for (item of menuItems; track item.path) {
          <ion-item
            tappable
            [routerLink]="spacePageUrl(item.path)"
            routerDirection="root"
            detail="true"
          >
            <ion-icon [name]="item.icon" slot="start" />
            <ion-label>{{ item.title }}</ion-label>
          </ion-item>
        }
      </ion-card>
    </ion-content>
  `,
})
export class SchoolusSpaceHomePageComponent extends SpaceBaseComponent {
  protected readonly menuItems = schoolMenuItems;
}
