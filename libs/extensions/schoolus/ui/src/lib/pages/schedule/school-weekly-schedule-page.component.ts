import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { CalendarComponent } from '@sneat/extension-calendarius-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';

// The weekly schedule — schoolus/school-schedule#ac:weekly-lessons-render
// (plan task 10).
//
// Reuses calendarius' OWN week view (`CalendarComponent`, selector
// `sneat-calendar`, bound to `tab="week"`) rather than a schoolus-built grid.
// This is the SAME component sneat.app's own CalendarPageComponent mounts for
// its week view (calendarius/frontend/.../pages/calendar/calendar-page.component.ts:
// `imports: [..., CalendarComponent]`, template `<sneat-calendar ... />`), so a
// school owner who has also used sneat.app sees the identical week grid — the
// "one UI language" doctrine that superseded this task's original plan of a
// from-scratch grid (see spec/plans/music-language-school-v1.md, task 10).
//
// The published @sneat/extension-calendarius-ui@0.24.4 peer-depends on
// @sneat/extension-calendarius-contract ^0.27.0, @sneat/extension-contactus-contract
// ^0.12.2 and @sneat/extension-contactus-ui ^0.14.0 (0.24.3's peer pinned
// contactus-ui to the EXACT string "0.14.0", not a caret range — a bug fixed
// upstream at calendarius#67; 0.24.4 carries the fix, which is why this repo
// takes ^0.24.4, not ^0.24.3), plus Angular >=22 <23. Every one of those is
// already satisfied by this repo's own pins (^0.27.1, ^0.12.2, ^0.14.0, Angular
// 22.1.3). The plan's original blocker compared the UI package's OWN version
// number (0.24.x) to the unrelated CONTRACT package's version (0.27.x) — two
// different packages — which was the wrong comparison; verified via `npm view`
// and `pnpm why` (see the plan's Task 10 note and the PR description).
//
// `CalendarComponent` requires `SCHEDULE_NAV_SERVICE` to be provided — its
// descendants (CalendarWeekdayComponent, CalendarAddButtonsComponent,
// CalendarDayComponent) call `inject(SCHEDULE_NAV_SERVICE)` unconditionally —
// so `provideCalendarius()` is added on the school space route
// (schoolus-space.routes.ts), and its `new-happening` / `happening/:happeningID`
// routes are mounted alongside 'schedule' (schoolus-routing.ts) so the week
// view's own "+" (add-happening) button and slot taps are not dead links. A
// 'calendar' redirect is ALSO mounted there: on a page load with no router
// history, HappeningFormComponent's post-create navigation falls back to
// `calendar` rather than popping — see schoolus-routing.ts's comment for the
// full reasoning and the found-in-review NG04002 this closes.
//
// Creation, editing, cancelling and deleting are deliberately calendarius' OWN
// buttons and pages, mounted as-is — schoolus does not build its own "new
// lesson" surface, nor hide calendarius' native admin actions (DELETE,
// CANCEL & ARCHIVE) on the mounted happening-detail page. "Read-only" is
// Task 11's own future schoolus-built lesson-detail surface (participants and
// price resolved to contactus names), not what this task mounts.
//
// No schoolus-side empty-state banner: calendarius' own week view already
// renders an honest per-weekday empty state ("Nothing scheduled yet for
// Monday.", calendar-weekday.component.html), so a second one here would only
// duplicate it — and would need a SECOND live Firestore listener on the same
// module document to compute (CalendarComponent already provides its own
// CalendariusSpaceService instance). Reuse, all the way down.
@Component({
  selector: 'schoolus-weekly-schedule-page',
  templateUrl: './school-weekly-schedule-page.component.html',
  imports: [
    SpaceServiceModule,
    CalendarComponent,
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonMenuButton,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'WeeklySchedulePageComponent' },
    SpaceComponentBaseParams,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeeklySchedulePageComponent extends SpaceBaseComponent {}
