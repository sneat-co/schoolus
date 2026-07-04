import { Route } from '@angular/router';

// Space-scoped routes for the schoolus (School Portal) extension: the role
// dashboard, the classes list + create, a class's roster/attendance/enrolment
// detail, and the people (contactus) screen. Each page reads live from Firestore
// and is lazily loaded.
export const schoolusRoutes: Route[] = [
  {
    path: 'home',
    data: { title: 'School Portal' },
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
    path: 'people',
    data: { title: 'People' },
    loadComponent: () =>
      import('./pages/people/schoolus-people-page.component').then(
        (m) => m.SchoolusPeoplePageComponent,
      ),
  },
];
