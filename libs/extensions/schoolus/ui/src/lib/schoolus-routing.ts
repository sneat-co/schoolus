import { Route } from '@angular/router';
import { ISchoolContactsRouteData } from './pages/contacts/school-contacts-page.component';
import { INotBuiltYetRouteData } from './pages/not-built-yet/not-built-yet-page.component';
import {
  SchoolRoleParent,
  SchoolRoleStudent,
  SchoolRoleTeacher,
  schoolParentRoles,
  schoolStudentRoles,
  schoolTeacherRoles,
} from './school-roles';

// Teachers / Students / Parents are ONE contacts page filtered by route data —
// see SchoolContactsPageComponent. Adding a fourth slice of the same people is
// a route entry here, not a new component.
const contactsPage = () =>
  import('./pages/contacts/school-contacts-page.component').then(
    (m) => m.SchoolContactsPageComponent,
  );

const contactsData = (data: ISchoolContactsRouteData) => ({ ...data });

const notBuiltYetPage = () =>
  import('./pages/not-built-yet/not-built-yet-page.component').then(
    (m) => m.NotBuiltYetPageComponent,
  );

const notBuiltYet = (data: INotBuiltYetRouteData) => ({ ...data });

// Space-scoped routes for the schoolus (School Portal) extension.
export const schoolusRoutes: Route[] = [
  {
    path: 'home',
    data: { title: 'School Portal' },
    loadComponent: () =>
      import('./pages/home/schoolus-space-home-page.component').then(
        (m) => m.SchoolusSpaceHomePageComponent,
      ),
  },
  {
    path: 'teachers',
    data: contactsData({
      title: 'Teachers',
      emoji: '🍎',
      // A small academy's administrator usually also teaches, so the staff
      // surface matches the administrative roles too — otherwise the school's
      // founder is missing from their own staff list.
      roles: schoolTeacherRoles,
      createRole: SchoolRoleTeacher,
      // The ONLY inviteRole in this app. See the guard test below.
      inviteRole: 'teacher',
    }),
    loadComponent: contactsPage,
  },
  {
    path: 'students',
    data: contactsData({
      title: 'Students',
      emoji: '🎓',
      // `pupil` is matched on READ only — contactus' own MemberRoleEducation
      // vocabulary has no `student`, so a learner written by another product
      // would otherwise be invisible here. Nothing writes it.
      roles: schoolStudentRoles,
      createRole: SchoolRoleStudent,
    }),
    loadComponent: contactsPage,
  },
  {
    path: 'parents',
    data: contactsData({
      title: 'Parents',
      emoji: '👨‍👩‍👧',
      // No `guardian`: it exists nowhere in contactus. The role is `parent`;
      // the KIND of relationship is contactus' FamilyMemberRelation.
      roles: schoolParentRoles,
      createRole: SchoolRoleParent,
    }),
    loadComponent: contactsPage,
  },
  {
    path: 'new-person/:role',
    data: { title: 'Add a person' },
    loadComponent: () =>
      import('./pages/new-person/new-person-page.component').then(
        (m) => m.NewPersonPageComponent,
      ),
  },
  {
    path: 'contact/:contactID',
    data: { title: 'Person' },
    loadComponent: () =>
      import('./pages/contact/school-contact-details-page.component').then(
        (m) => m.SchoolContactDetailsPageComponent,
      ),
  },
  {
    // The invite page is the SHARED one from contactus — the role comes from
    // this param, so the school's role vocabulary lives here in the routing and
    // the page itself stays product-neutral.
    //
    // Only staff surfaces link here. Inviting a student or a parent would
    // append their uid to space.userIDs on claim, and the deployed Firestore
    // rules would then grant them read of every child's records in the school.
    path: 'invite/:role',
    data: { title: 'Invite' },
    loadComponent: () =>
      import('@sneat/extension-contactus-ui').then(
        (m) => m.InviteMemberPageComponent,
      ),
  },
  {
    // Named by the side menu, and honest about not existing yet rather than
    // rendering an empty list that reads as "you have no groups".
    path: 'groups',
    data: notBuiltYet({
      title: 'Groups',
      emoji: '🎼',
      summary:
        'Groups — your ensembles, choirs and language levels — are designed but not built yet.',
      detail:
        'When they arrive, a group will be a named set of the school’s own people, so a student in three groups is still one record you edit in one place.',
    }),
    loadComponent: notBuiltYetPage,
  },
  {
    path: 'schedule',
    data: notBuiltYet({
      title: 'Schedule',
      emoji: '🗓️',
      summary: 'The weekly lesson schedule is not built yet.',
      detail:
        'It will read your lessons from the shared calendar rather than storing a timetable of its own — which is also why there is nothing here to show you in the meantime.',
    }),
    loadComponent: notBuiltYetPage,
  },
];
