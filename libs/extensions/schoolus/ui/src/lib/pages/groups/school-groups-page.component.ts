import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonSkeletonText,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { CONTACTUS_SPACE_SERVICE } from '@sneat/extension-contactus-contract';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { of } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { deriveSchoolGroups, ISchoolGroupSummary } from '../../school-groups';

// Groups — Ensembles, choirs and language levels. A Group has no document of
// its own (decision 0002): every row here is derived from the `group:` tags
// the school's own contacts already carry.
// See school-groups#REQ:group-list-and-create.
@Component({
  selector: 'schoolus-school-groups-page',
  templateUrl: './school-groups-page.component.html',
  imports: [
    SpaceServiceModule,
    RouterLink,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonMenuButton,
    IonSkeletonText,
    IonText,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'SchoolGroupsPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolGroupsPageComponent extends SpaceBaseComponent {
  protected readonly $groups = signal<
    readonly ISchoolGroupSummary[] | undefined
  >(undefined);
  protected readonly $error = signal<string | undefined>(undefined);

  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);

  constructor() {
    super();
    this.spaceIDChanged$
      .pipe(
        this.takeUntilDestroyed(),
        distinctUntilChanged(),
        switchMap((spaceID) => {
          this.$groups.set(undefined);
          this.$error.set(undefined);
          if (!spaceID) {
            return of(undefined);
          }
          return this.contactusSpaceService.watchContactBriefs(spaceID).pipe(
            map((contacts) => deriveSchoolGroups(contacts)),
            catchError((err) => {
              this.errorLogger.logError(err, 'Failed to load school groups');
              this.$error.set('Failed to load groups.');
              return of(undefined);
            }),
          );
        }),
      )
      .subscribe((groups) => this.$groups.set(groups));
  }

  protected groupUrl(groupID: string): string {
    return this.spacePageUrl('groups/' + groupID);
  }

  protected newGroupUrl(): string {
    return this.spacePageUrl('groups/new');
  }
}
