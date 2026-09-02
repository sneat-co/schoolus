import { Route } from '@angular/router';
import { ISchoolContactsRouteData } from './pages/contacts/school-contacts-page.component';
import { INotBuiltYetRouteData } from './pages/not-built-yet/not-built-yet-page.component';
import { inviteRoleGuard, newPersonRoleGuard } from './role-param.guard';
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
    // canActivate re-checks the URL's :role segment against the OQ7 WRITE
    // vocabulary (teacher|student|parent) at RUNTIME. Without it,
    // NewPersonPageComponent would write whatever string sat in the URL
    // straight onto the created contact's roles — /new-person/pupil (the
    // read-only synonym) or /new-person/guardian (nowhere in contactus)
    // included. See role-param.guard.ts and its runtime navigation spec.
    path: 'new-person/:role',
    data: { title: 'Add a person' },
    canActivate: [newPersonRoleGuard],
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
    //
    // That is why this route DATA declares no `inviteRole` other than
    // `teacher` elsewhere in this table (the guard test below asserts it) —
    // but route data only describes what the UI offers a visitor who clicks
    // a link, and this `:role` segment is a bare URL param a visitor can set
    // to anything. canActivate re-checks it at RUNTIME and refuses+redirects
    // if it is not `teacher`. See role-param.guard.ts and its runtime
    // navigation spec, which proves /invite/parent is refused, not merely
    // undeclared.
    path: 'invite/:role',
    data: { title: 'Invite' },
    canActivate: [inviteRoleGuard],
    loadComponent: () =>
      import('@sneat/extension-contactus-ui').then(
        (m) => m.InviteMemberPageComponent,
      ),
  },
  {
    // Groups — school-groups feature, phase B. A Group has no document of
    // its own (decision 0002): it is derived from the `group:`/`group-name:`
    // tags on the school's own contacts. See school-groups.ts.
    path: 'groups',
    data: { title: 'Groups' },
    loadComponent: () =>
      import('./pages/groups/school-groups-page.component').then(
        (m) => m.SchoolGroupsPageComponent,
      ),
  },
  {
    path: 'groups/new',
    data: { title: 'New Group' },
    loadComponent: () =>
      import('./pages/new-group/new-group-page.component').then(
        (m) => m.NewGroupPageComponent,
      ),
  },
  {
    path: 'groups/:groupID',
    data: { title: 'Group' },
    loadComponent: () =>
      import('./pages/group-detail/school-group-detail-page.component').then(
        (m) => m.SchoolGroupDetailPageComponent,
      ),
  },
  {
    path: 'groups/:groupID/add-member',
    data: { title: 'Add to group' },
    loadComponent: () =>
      import('./pages/add-group-member/add-group-member-page.component').then(
        (m) => m.AddGroupMemberPageComponent,
      ),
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
