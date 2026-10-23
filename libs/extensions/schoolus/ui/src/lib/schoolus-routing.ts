import { Route } from '@angular/router';
import { calendariusRoutes } from '@sneat/extension-calendarius';
import { ISchoolContactsRouteData } from './pages/contacts/school-contacts-page.component';
import { inviteRoleGuard, newPersonRoleGuard } from './role-param.guard';
// Pulls the ISchoolusService watch* augmentation into every compilation that
// loads these routes, including the app build (which follows imports rather
// than the UI lib's `include`).
import './schoolus-reads';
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

const weeklySchedulePage = () =>
  import('./pages/schedule/school-weekly-schedule-page.component').then(
    (m) => m.WeeklySchedulePageComponent,
  );

// calendarius' OWN 'new-happening' and 'happening/:happeningID' routes — the
// SAME pages sneat-app mounts (space-routing.module.ts: `...calendariusRoutes`).
// The 'schedule' route below embeds calendarius' week view, and that view's
// own "+" button and slot taps navigate to these paths unconditionally
// (CalendarAddButtonsComponent / CalendarWeekdayComponent / DaySlotItemComponent
// all call SCHEDULE_NAV_SERVICE / CalendarNavService with no guard) — without
// them mounted, both are dead links (NG04002). calendarius' own 'calendar'
// page (CalendarPageComponent) is NOT reused: this app's 'schedule' route is
// the entry point, with its own school-branded shell.
//
// This mounts calendarius' generic, unmodified happening pages — zero schoolus
// code — so it is NOT school-schedule Task 11 (a schoolus-built, read-only
// lesson-detail surface with participants/price resolved via contactus
// briefs), which stays unbuilt. The mounted 'happening/:happeningID' page
// keeps calendarius' own native admin actions (edit, cancel & archive,
// delete) — reused wholesale, not hidden. It DOES make lesson creation
// mechanically reachable, which is Open Question 4's own answer ("the
// Schedule create lessons through calendarius' own flow" — resolved; see the
// plan's Open Questions).
const calendariusHappeningRoutes: Route[] = calendariusRoutes.filter(
  (r) => r.path === 'new-happening' || r.path === 'happening/:happeningID',
);

// MERGE-BLOCKING finding from adversarial review, fixed here:
// `HappeningFormComponent`'s post-create navigation
// (calendarius/.../happening-form/happening-form.component.ts) does
// `if (RoutingState.hasHistory()) navController.pop(); else
// spaceNavService.navigateBackToSpacePage(space, 'calendar')` — and
// `hasHistory()` is `history.length > 1` counted from `NavigationEnd` events
// IN THE CURRENT APP INSTANCE (sneat-libs' RoutingState). A full page load
// straight onto `/new-happening` (bookmark, refresh, shared link, PWA
// relaunch) has exactly one `NavigationEnd`, so `hasHistory()` is false and
// the fallback fires — landing on a route this app must therefore mount, or
// the created lesson dead-ends on NG04002 with no visible error, and the
// admin's likely next move (press "Create" again) duplicates it. Proven in a
// real Chromium run against the built bundle before this fix.
//
// `schedule` stays the single entry point (not calendarius' own
// CalendarPageComponent, which this app never mounts), so 'calendar' redirects
// there rather than rendering a second calendar shell.
const calendarRedirectRoute: Route = {
  path: 'calendar',
  redirectTo: 'schedule',
  pathMatch: 'full',
};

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
    // Counts for classes and enrolments. Not `home`: the overview stays the
    // way in to the five school surfaces and deliberately renders no counts.
    path: 'dashboard',
    data: { title: 'Dashboard' },
    loadComponent: () =>
      import('./pages/dashboard/schoolus-dashboard-page.component').then(
        (m) => m.SchoolusDashboardPageComponent,
      ),
  },
  {
    path: 'classes',
    data: { title: 'Classes' },
    loadComponent: () =>
      import('./pages/classes/schoolus-classes-page.component').then(
        (m) => m.SchoolusClassesPageComponent,
      ),
  },
  {
    path: 'classes/new',
    data: { title: 'New class' },
    loadComponent: () =>
      import('./pages/classes/schoolus-new-class-page.component').then(
        (m) => m.SchoolusNewClassPageComponent,
      ),
  },
  {
    path: 'class/:classID',
    data: { title: 'Class' },
    loadComponent: () =>
      import('./pages/class/schoolus-class-page.component').then(
        (m) => m.SchoolusClassPageComponent,
      ),
  },
  {
    path: 'class/:classID/enrol',
    data: { title: 'Enrol students' },
    loadComponent: () =>
      import('./pages/class/schoolus-enrol-student-page.component').then(
        (m) => m.SchoolusEnrolStudentPageComponent,
      ),
  },
  {
    path: 'class/:classID/attendance',
    data: { title: 'Attendance' },
    loadComponent: () =>
      import('./pages/class/schoolus-attendance-page.component').then(
        (m) => m.SchoolusAttendancePageComponent,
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
    data: { title: 'Schedule' },
    loadComponent: weeklySchedulePage,
  },
  {
    // The upgrade path for a school that already exists
    // (school-plans-and-billing REQ:plan-page-for-existing-school). Mounted
    // HERE, under `space/:spaceType/:spaceID`, and not in the registration
    // wizard: the wizard's own plan step can only address the school it just
    // created in this browser session, so an owner who closed the tab — or who
    // runs two schools — had no way back to plan selection at all.
    //
    // Deliberately NOT in `schoolMenuItems`: that array is the school's five
    // navigational surfaces, asserted item-for-item by school-menu-items.spec
    // and route-covered by the spec below. The entry point is a button on the
    // school's home page instead (REQ:upgrade-entry-point-on-school-home
    // explicitly allows either).
    path: 'plan',
    data: { title: 'Plan' },
    loadComponent: () =>
      import('./pages/plan/school-plan-page.component').then(
        (m) => m.SchoolPlanPageComponent,
      ),
  },
  calendarRedirectRoute,
  ...calendariusHappeningRoutes,
];
