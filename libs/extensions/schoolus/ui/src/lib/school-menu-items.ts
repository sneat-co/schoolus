// The school's navigation, defined once: the side menu and the overview page's
// menu card render the same items, so the two can never drift apart. A test in
// schoolus-routing.spec.ts asserts every path here has a matching route.
export interface ISchoolMenuItem {
  readonly path: string;
  readonly title: string;
  readonly icon: string;
}

// Five items, and deliberately no `…For(isChildSpace)` variant. sneat-club's
// blueprint drops "Teams" inside a team, because a club's team is a CHILD
// SPACE. A school Group is not a Space at all (decision 0002) — it is a tag on
// the school's own contacts — so there is no child space to detect and nothing
// to hide. The menu is the same five items everywhere this app renders.
export const schoolMenuItems: readonly ISchoolMenuItem[] = [
  { path: 'teachers', title: 'Teachers', icon: 'school-outline' },
  { path: 'students', title: 'Students', icon: 'people-outline' },
  { path: 'parents', title: 'Parents', icon: 'person-circle-outline' },
  { path: 'groups', title: 'Groups', icon: 'albums-outline' },
  { path: 'schedule', title: 'Schedule', icon: 'calendar-outline' },
];
