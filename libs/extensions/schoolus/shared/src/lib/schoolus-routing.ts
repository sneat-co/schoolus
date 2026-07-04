import { Route } from '@angular/router';

// Space-scoped routes for the schoolus (School Portal) extension. This is the
// first buildable scaffold: a single Home page. Class/timetable/attendance/grade
// pages will be added here as the MVP lands.
export const schoolusRoutes: Route[] = [
  {
    path: 'home',
    data: { title: 'School Portal' },
    loadComponent: () =>
      import('./pages/home/schoolus-space-home-page.component').then(
        (m) => m.SchoolusSpaceHomePageComponent,
      ),
  },
];
