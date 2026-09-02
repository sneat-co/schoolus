import { CalendarHappeningBriefsByID } from '@sneat/extension-calendarius-contract';

// Pure so it is testable without TestBed — this library's OWN test target has
// no Angular/JIT wiring (plain `vitest run`; see schoolus-routing.spec.ts's
// header comment), and CalendariusSpaceService cannot be reliably stubbed
// through TestBed.overrideProvider once it is registered as a component- or
// route-level `providers: [ClassRef]` entry (proven while building this
// task's tests — see schoolus-space.routes.ts's comment). Keeping the actual
// decision in a plain function means the honest-empty-state logic itself has
// a fast, deterministic, DI-free test regardless of that limitation.
export function hasNoRecurringLessons(
  recurringHappenings: Readonly<CalendarHappeningBriefsByID> | undefined,
): boolean {
  return Object.keys(recurringHappenings ?? {}).length === 0;
}
