import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { IIdAndBrief } from '@sneat/core';
import {
  CONTACTUS_SPACE_SERVICE,
  IContactBrief,
} from '@sneat/extension-contactus-contract';
import { memberInviteErrorMessage } from '@sneat/extension-contactus-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { forkJoin } from 'rxjs';
import { take } from 'rxjs/operators';
import { GroupMemberPickerComponent } from '../../group-member-picker/group-member-picker.component';
import { GroupMembershipService } from '../../services/group-membership.service';

// A new Group. school-groups#REQ:group-list-and-create: "Because a Group's
// existence is derived from its members, the create flow MUST take the
// Group's name AND AT LEAST ONE MEMBER before it commits — a name with no
// members does not persist and MUST NOT be presented as if it will."
//
// The groupID is minted ONCE, when this page opens, and reused on every
// retry — school-groups#REQ:idempotent-creation. Since the server-side write
// (GroupMembershipService) already treats re-adding an existing role as a
// no-op, retrying after a partial failure (some members tagged, some not)
// converges on the same Group rather than making a second one, without this
// page needing to track which of the selected contacts already succeeded.
function newGroupID(): string {
  return `g-${globalThis.crypto.randomUUID()}`;
}

@Component({
  selector: 'schoolus-new-group-page',
  templateUrl: './new-group-page.component.html',
  imports: [
    SpaceServiceModule,
    FormsModule,
    GroupMemberPickerComponent,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonMenuButton,
    IonText,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'NewGroupPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewGroupPageComponent extends SpaceBaseComponent {
  protected readonly groupID = newGroupID();

  protected name = '';
  protected readonly $selectedIDs = signal<readonly string[]>([]);
  protected readonly $contacts = signal<
    readonly IIdAndBrief<IContactBrief>[] | undefined
  >(undefined);
  protected readonly $creating = signal(false);
  protected readonly $error = signal<string | undefined>(undefined);

  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);
  private readonly groupMembership = inject(GroupMembershipService);

  protected listUrl(): string {
    return this.spacePageUrl('groups');
  }

  constructor() {
    super();
    this.spaceIDChanged$.pipe(this.takeUntilDestroyed()).subscribe((spaceID) => {
      if (!spaceID) {
        this.$contacts.set(undefined);
        return;
      }
      this.contactusSpaceService
        .watchContactBriefs(spaceID)
        .pipe(this.takeUntilDestroyed())
        .subscribe({
          next: (contacts) => this.$contacts.set(contacts),
          error: (err: unknown) =>
            this.errorLogger.logError(err, 'Failed to load school contacts'),
        });
    });
  }

  protected onSelectedChange(ids: readonly string[]): void {
    this.$selectedIDs.set(ids);
  }

  protected canCreate(): boolean {
    return (
      !!this.name.trim() &&
      this.$selectedIDs().length > 0 &&
      !this.$creating()
    );
  }

  protected create(): void {
    const spaceID = this.$spaceID();
    const name = this.name.trim();
    const memberIDs = this.$selectedIDs();
    if (!spaceID || !name || memberIDs.length === 0 || this.$creating()) {
      return;
    }
    this.$creating.set(true);
    this.$error.set(undefined);

    forkJoin(
      memberIDs.map((contactID) =>
        this.groupMembership.addContactToGroup(
          spaceID,
          contactID,
          this.groupID,
          name,
        ),
      ),
    )
      .pipe(take(1), this.takeUntilDestroyed())
      .subscribe({
        next: () => {
          // Screen-flow rule: a create lands on the created entity's details
          // page, replacing this form in history.
          this.navController
            .navigateForward(this.spacePageUrl('groups/' + this.groupID), {
              replaceUrl: true,
            })
            .catch(
              this.errorLogger.logErrorHandler(
                'Failed to navigate to the new group',
              ),
            );
        },
        error: (err: unknown) => {
          this.$creating.set(false);
          this.$error.set(
            memberInviteErrorMessage(err, 'We could not create this group.'),
          );
          this.errorLogger.logError(err, 'Failed to create a school group');
        },
      });
  }
}
