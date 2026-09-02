import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { map } from 'rxjs/operators';

// A surface the school menu names but v1 has not built yet.
//
// This exists because of schoolus#REQ:honest-placeholders, which allows exactly
// two treatments for a capability that does not exist: leave it out of
// navigation, or SAY it is not available yet. It explicitly forbids the third
// option — an empty list, which reads as "you have no groups" when the truth is
// "we have not built groups". The distinction matters to a school owner
// deciding whether the product does what they need.
//
// Each page states what it will do and what it does NOT do yet, so nobody has
// to guess whether they are looking at a bug, empty data, or a gap.
export interface INotBuiltYetRouteData {
  readonly title: string;
  readonly emoji: string;
  readonly summary: string;
  readonly detail: string;
}

@Component({
  selector: 'schoolus-not-built-yet-page',
  imports: [
    SpaceServiceModule,
    IonBackButton,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonMenuButton,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'NotBuiltYetPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header>
      <ion-toolbar color="light">
        <ion-buttons slot="start">
          <ion-back-button [text]="null" [defaultHref]="$defaultBackUrl()" />
        </ion-buttons>
        <ion-title
          >{{ $data().emoji }} {{ $data().title }}
          @if ($space().brief?.title) {
            &#64; {{ $space().brief?.title }}
          }
        </ion-title>
        <ion-buttons slot="end">
          <ion-menu-button menu="mainMenu" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-card class="last-child-no-border">
        <ion-item lines="none">
          <ion-label class="ion-text-wrap">
            <h2>Not available yet</h2>
            <p>{{ $data().summary }}</p>
            <p>{{ $data().detail }}</p>
          </ion-label>
        </ion-item>
      </ion-card>
    </ion-content>
  `,
})
export class NotBuiltYetPageComponent extends SpaceBaseComponent {
  private readonly $routeData = toSignal(
    this.route.data.pipe(map((d) => d as unknown as INotBuiltYetRouteData)),
  );
  private readonly fallback = signal<INotBuiltYetRouteData>({
    title: 'Coming soon',
    emoji: '🚧',
    summary: 'This part of School Portal has not been built yet.',
    detail: 'It is on the way.',
  });

  protected readonly $data = (): INotBuiltYetRouteData =>
    this.$routeData() ?? this.fallback();
}
