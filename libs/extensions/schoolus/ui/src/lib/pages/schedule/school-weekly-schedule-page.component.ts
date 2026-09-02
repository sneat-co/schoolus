import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IonBackButton,
  IonButtons,
  IonCard,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import {
  CalendarComponent,
  CalendariusSpaceService,
} from '@sneat/extension-calendarius-ui';
import {
  SpaceBaseComponent,
  SpaceComponentBaseParams,
} from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { distinctUntilChanged, of, switchMap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { hasNoRecurringLessons } from './weekly-schedule.logic';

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
// The published @sneat/extension-calendarius-ui@0.24.3 peer-depends on
// @sneat/extension-calendarius-contract ^0.27.0, @sneat/extension-contactus-contract
// 0.12.2 and @sneat/extension-contactus-ui 0.14.0, plus Angular >=22 <23 — all
// already satisfied by this repo's own pins (^0.27.1, ^0.12.2, ^0.14.0, Angular
// 22.1.3). The plan's original blocker compared the UI package's OWN version
// number (0.24.x) to the unrelated CONTRACT package's version (0.27.x) — two
// different packages — which was the wrong comparison; verified via `npm view`
// and `pnpm why` (see the plan's Task 10 note and the PR description).
//
// `CalendarComponent` requires `SCHEDULE_NAV_SERVICE` to be provided — its
// descendants (CalendarWeekdayComponent, CalendarAddButtonsComponent) call
// `inject(SCHEDULE_NAV_SERVICE)` unconditionally — so `provideCalendarius()`
// is added on the school space route (schoolus-space.routes.ts), and its
// `new-happening` / `happening/:happeningID` routes are mounted alongside
// 'schedule' (schoolus-routing.ts) so the week view's own "+" (add-happening)
// button and slot taps are not dead links. Creation is deliberately calendarius'
// OWN add-happening buttons, mounted as-is — schoolus does not build its own
// "new lesson" affordance. See both files' comments for the full reasoning.
//
// This does NOT build schoolus' own lesson-detail surface (Task 11:
// participants/price resolved via contactus briefs) — that stays unbuilt, and
// 'happening/:happeningID' here renders calendarius' OWN, unmodified
// HappeningPageComponent.
@Component({
  selector: 'schoolus-weekly-schedule-page',
  templateUrl: './school-weekly-schedule-page.component.html',
  imports: [
    SpaceServiceModule,
    CalendarComponent,
    IonBackButton,
    IonButtons,
    IonCard,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonMenuButton,
    IonTitle,
    IonToolbar,
  ],
  providers: [
    { provide: ClassName, useValue: 'WeeklySchedulePageComponent' },
    SpaceComponentBaseParams,
    // A SEPARATE instance from the one CalendarComponent provides for itself
    // (it is not providedIn: 'root' — every consumer provides its own, exactly
    // as CalendarComponent's own decorator does). Used only to decide whether
    // to show the honest empty state below; the calendar itself reads through
    // its own instance.
    CalendariusSpaceService,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeeklySchedulePageComponent extends SpaceBaseComponent {
  private readonly calendariusSpaceService = inject(CalendariusSpaceService);

  // undefined while loading or on error (shows neither the empty-state card
  // nor suppresses the calendar — the calendar has its own loading/error
  // handling); true only once we positively know there are zero recurring
  // happenings for this space. The actual "is this empty" decision is the
  // pure hasNoRecurringLessons() (weekly-schedule.logic.ts) — kept pure and
  // DI-free so it has a direct unit test; this signal is the thin plumbing
  // that feeds it live data.
  protected readonly $hasNoLessons = toSignal(
    this.spaceIDChanged$.pipe(
      this.takeUntilDestroyed(),
      distinctUntilChanged(),
      switchMap((spaceID) => {
        if (!spaceID) {
          return of(undefined);
        }
        return this.calendariusSpaceService
          .watchSpaceModuleRecord(spaceID)
          .pipe(
            map((record) =>
              hasNoRecurringLessons(record?.dbo?.recurringHappenings),
            ),
            catchError((err) => {
              // Non-fatal for this page: the calendar renders its OWN error
              // state independently. Logged so it is not silent.
              this.errorLogger.logError(
                err,
                'Failed to check whether the school has any lessons yet',
              );
              return of(undefined);
            }),
          );
      }),
    ),
    { initialValue: undefined },
  );
}
