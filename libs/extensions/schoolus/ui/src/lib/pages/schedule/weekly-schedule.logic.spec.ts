import { ICalendarHappeningBrief } from '@sneat/extension-calendarius-contract';
import { hasNoRecurringLessons } from './weekly-schedule.logic';

describe('hasNoRecurringLessons', () => {
  it('is true when the map is undefined (space not yet loaded / no brief)', () => {
    expect(hasNoRecurringLessons(undefined)).toBe(true);
  });

  it('is true when the map is empty', () => {
    expect(hasNoRecurringLessons({})).toBe(true);
  });

  it('is false once a recurring happening exists, regardless of its shape', () => {
    const brief: ICalendarHappeningBrief = {
      type: 'recurring',
      status: 'active',
      kind: 'activity',
      title: 'Guitar Basics',
      slots: {
        s1: {
          repeats: 'weekly',
          weekdays: ['mo'],
          start: { time: '16:00' },
          end: { time: '17:00' },
        },
      },
    };
    expect(hasNoRecurringLessons({ h1: brief })).toBe(false);
  });

  it('is false even for a STRIPPED brief (no `related`) — week-view rendering does not depend on participants', () => {
    // A brief written under the pre-fix calendarius pin loses `related` when
    // prices are set (dal4calendarius/worker.go, sneat-go pin history), but
    // keeps title/slots/status — enough for hasNoRecurringLessons and for the
    // week grid itself. Missing participants/price is Task 11's concern, not
    // this task's — see the plan's Task 10 note (Open Question 5).
    const stripped = {
      type: 'recurring',
      status: 'active',
      kind: 'activity',
      title: 'Piano — priced, briefs stripped',
      slots: {
        s1: { repeats: 'weekly', weekdays: ['we'] },
      },
      // no `related`
    } as ICalendarHappeningBrief;
    expect(hasNoRecurringLessons({ h2: stripped })).toBe(false);
  });
});
