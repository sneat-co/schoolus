import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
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
  IonMenuButton,
  IonNote,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  CONTACT_SERVICE,
  ICreateContactPersonRequest,
} from '@sneat/extension-contactus-contract';
import { memberInviteErrorMessage } from '@sneat/extension-contactus-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { map } from 'rxjs/operators';
import {
  SCHOOL_WRITE_ROLES,
  SchoolRoleParent,
  SchoolRoleStudent,
  SchoolRoleTeacher,
} from '../../school-roles';

// Adds a person to the school.
//
// THE BOUNDARY LIVES HERE. A student or a parent is created with
// `contactus/create_contact` — a record about a person. It must NEVER be
// `contactus/create_member`, which force-appends the platform `member` role and
// puts the person on the invite path whose claim writes their uid into
// `space.userIDs`; the deployed Firestore rules then grant read of the school's
// entire subtree, including every other child's records. See decision 0001, and
// the guard test in schoolus-routing.spec.ts that asserts this file calls the
// right endpoint.
//
// Staff DO become members, and that is deliberate — but they get there through
// the invite flow (invite/:role), not through this page.
//
// There is no blueprint for this page: sneat-club has no create-contact screen
// at all and creates every person through the invite flow.

const ROLE_LABELS: Record<string, { title: string; emoji: string; hint: string }> =
  {
    [SchoolRoleTeacher]: {
      title: 'teacher',
      emoji: '🍎',
      hint: 'Adds them to your Teachers list. To give them their own sign-in, use Invite instead.',
    },
    [SchoolRoleStudent]: {
      title: 'student',
      emoji: '🎓',
      hint: 'A record you keep about a learner. Students do not get a login.',
    },
    [SchoolRoleParent]: {
      title: 'parent',
      emoji: '👨‍👩‍👧',
      hint: 'Who to call about a child. Parents do not get a login.',
    },
  };

@Component({
  selector: 'schoolus-new-person-page',
  templateUrl: './new-person-page.component.html',
  imports: [
    SpaceServiceModule,
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonMenuButton,
    IonNote,
    IonText,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'NewPersonPageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewPersonPageComponent extends SpaceBaseComponent {
  protected firstName = '';
  protected lastName = '';

  protected readonly $creating = signal(false);
  protected readonly $error = signal<string | undefined>(undefined);

  private readonly contactService = inject(CONTACT_SERVICE);

  private readonly $routeRole = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('role'))),
  );
  // Defense in depth alongside newPersonRoleGuard (role-param.guard.ts),
  // which refuses navigation before this component ever mounts for a role
  // outside SCHOOL_WRITE_ROLES. This computed exists so that IF this
  // component is ever reached another way — the guard removed, the
  // component reused elsewhere — the raw URL segment still cannot become
  // the role written to create_contact; it silently falls back to the
  // safest default instead.
  protected readonly $role = computed(() => {
    const raw = this.$routeRole();
    return raw && SCHOOL_WRITE_ROLES.includes(raw) ? raw : SchoolRoleStudent;
  });
  protected readonly $label = computed(
    () => ROLE_LABELS[this.$role()] ?? ROLE_LABELS[SchoolRoleStudent],
  );
  // Where the back button and a cancel go: the roster this person will join.
  protected readonly $listUrl = computed(() =>
    this.spacePageUrl(this.$role() + 's'),
  );

  protected create(): void {
    const spaceID = this.$spaceID();
    const firstName = this.firstName.trim();
    if (!spaceID || !firstName || this.$creating()) {
      return;
    }
    this.$creating.set(true);
    this.$error.set(undefined);

    const role = this.$role();
    const request: ICreateContactPersonRequest = {
      spaceID,
      type: 'person',
      status: 'active',
      // Top-level roles is what the backend appends onto the contact.
      roles: [role],
      person: {
        type: 'person',
        status: 'active',
        ageGroup: 'unknown',
        gender: 'unknown',
        roles: [role],
        names: {
          firstName,
          lastName: this.lastName.trim() || undefined,
        },
      },
    };

    this.contactService
      .createContact({ id: spaceID }, request)
      .pipe(this.takeUntilDestroyed())
      .subscribe({
        next: (contact) => {
          // Screen-flow rule: a create lands on the created entity's details
          // page, using the returned id, replacing this form in history so Back
          // does not re-open a form that has already been submitted.
          this.navController
            .navigateForward(this.spacePageUrl('contact/' + contact.id), {
              replaceUrl: true,
            })
            .catch(
              this.errorLogger.logErrorHandler(
                'Failed to navigate to the new person',
              ),
            );
        },
        error: (err: unknown) => {
          this.$creating.set(false);
          this.$error.set(
            memberInviteErrorMessage(
              err,
              `We could not add this ${this.$label().title}.`,
            ),
          );
          this.errorLogger.logError(err, 'Failed to create a school contact');
        },
      });
  }
}
