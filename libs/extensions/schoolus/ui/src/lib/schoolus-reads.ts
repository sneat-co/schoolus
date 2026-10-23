import type {
  IAttendanceRecordDbo,
  IEnrolmentDbo,
  ISchoolClassDbo,
  ISchoolProfileDbo,
} from '@sneat/extension-schoolus-contract';
import type { ISpaceContext } from '@sneat/space-models';
import type { Observable } from 'rxjs';

// A stored schoolus DBO carries no `id` of its own — the id is the Firestore
// document id — so read methods surface it via this wrapper.
export type IWithID<T> = T & { readonly id: string };

// The implicit single academic year used before multi-year/term management
// ships. Classes and enrolments created here reference this id so the graph
// stays consistent; a later academic-year feature can migrate these onto
// real, dated IAcademicYear records.
//
// It is not on the published `@sneat/extension-schoolus-contract` (that
// package lives in another repo). Keep it next to the screens that send it.
export const schoolusDefaultAcademicYearID = 'default';

// watch* is likewise not on the published contract yet. Augmenting the
// interface here is what lets pages call those reads through SCHOOLUS_SERVICE
// without this UI lib importing the runtime implementation.
declare module '@sneat/extension-schoolus-contract' {
  interface ISchoolusService {
    watchSchoolProfile(
      space: ISpaceContext,
    ): Observable<IWithID<ISchoolProfileDbo> | undefined>;
    watchClasses(space: ISpaceContext): Observable<IWithID<ISchoolClassDbo>[]>;
    watchClass(
      space: ISpaceContext,
      classID: string,
    ): Observable<IWithID<ISchoolClassDbo> | undefined>;
    watchEnrolments(
      space: ISpaceContext,
      classID?: string,
    ): Observable<IWithID<IEnrolmentDbo>[]>;
    watchAttendanceForLesson(
      space: ISpaceContext,
      lessonID: string,
    ): Observable<IWithID<IAttendanceRecordDbo>[]>;
    watchAttendanceForEnrolment(
      space: ISpaceContext,
      enrolmentID: string,
    ): Observable<IWithID<IAttendanceRecordDbo>[]>;
  }
}
