import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { IRecord } from '@sneat/data';
import { ISpaceContext } from '@sneat/space-models';
import {
  collection,
  doc,
  Firestore,
  onSnapshot,
  query,
  where,
  type CollectionReference,
  type DocumentData,
  type Query,
} from 'firebase/firestore';
import { Observable, map, of } from 'rxjs';
import {
  IAttendanceRecordDbo,
  ICreateClassRequest,
  IEnrolmentDbo,
  IEnrolStudentRequest,
  IGradeDbo,
  IMarkAttendanceRequest,
  IRecordGradeRequest,
  ISchoolClassContext,
  ISchoolClassDbo,
  ISchoolProfileDbo,
  ISchoolusService,
  schoolusExtPath,
} from '@sneat/extension-schoolus-contract';

// A stored schoolus DBO carries no `id` of its own — the id is the Firestore
// document id — so reads surface it on the value the pages bind to.
type IWithID<T> = T & { readonly id: string };

// SchoolusService is the concrete implementation of the ISchoolusService
// contract, bound to the SCHOOLUS_SERVICE token by provideSchoolus().
//
// READS go directly to Firestore under `/spaces/{spaceID}/ext/schoolus/{collection}`
// (space members have Firestore read access). The modular SDK is used — the
// app no longer depends on `@angular/fire` — and `Firestore` is the DI token
// `provideSneatFirestore()` registers.
//
// WRITES go through the schoolus Go backend (`SneatApiService.post`), which
// owns every write via the Admin SDK. Firestore security rules deny direct
// client writes to `/spaces/**`.
//
// `Omit<…, 'getTimetable'>`: getTimetable() called `GET /v0/schoolus/timetable`,
// a route `api4schoolus/routes.go` has never registered — it 404s in production
// and always has. It is omitted rather than stubbed or reimplemented as a
// Firestore watch of a collection the backend does not write. The schedule
// surface reads Calendarius instead (school-schedule#REQ:remove-dead-timetable).
//
// The member still stands in the PUBLISHED contract, so dropping it from the
// interface here is what removes it from the consumed surface. Removing it from
// the contract itself needs a `@sneat/extension-schoolus-contract` release,
// which lives in another repo; until that lands this Omit is the honest
// spelling of "this app does not implement that, on purpose".
//
// The watch* members are not on that published contract yet (same other repo).
// They live on this class, and the UI lib augments `ISchoolusService` so pages
// can call them through the SCHOOLUS_SERVICE token.
@Injectable()
export class SchoolusService implements Omit<ISchoolusService, 'getTimetable'> {
  private readonly fs = inject(Firestore);
  private readonly sneatApiService = inject(SneatApiService);

  private readCol(
    spaceID: string,
    name: string,
  ): CollectionReference<DocumentData> {
    return collection(this.fs, 'spaces', spaceID, 'ext', schoolusExtPath, name);
  }

  private watchQuery<T>(q: Query<DocumentData>): Observable<IWithID<T>[]> {
    return new Observable((subscriber) =>
      onSnapshot(
        q,
        (snap) => {
          subscriber.next(
            snap.docs.map((d) => ({ ...(d.data() as T), id: d.id })),
          );
        },
        (error) => subscriber.error(error),
      ),
    );
  }

  private watchList<T>(
    spaceID: string,
    name: string,
    filter?: { field: string; value: string },
  ): Observable<IWithID<T>[]> {
    if (!spaceID) {
      return of([]);
    }
    const colRef = this.readCol(spaceID, name);
    const q = filter
      ? query(colRef, where(filter.field, '==', filter.value))
      : query(colRef);
    return this.watchQuery<T>(q);
  }

  private watchDoc<T>(
    spaceID: string,
    name: string,
    id: string,
  ): Observable<IWithID<T> | undefined> {
    if (!spaceID || !id) {
      return of(undefined);
    }
    const ref = doc(this.readCol(spaceID, name), id);
    return new Observable((subscriber) =>
      onSnapshot(
        ref,
        (snap) => {
          subscriber.next(
            snap.exists() ? { ...(snap.data() as T), id: snap.id } : undefined,
          );
        },
        (error) => subscriber.error(error),
      ),
    );
  }

  // --- School profile (read) --------------------------------------------------

  public watchSchoolProfile(
    space: ISpaceContext,
  ): Observable<IWithID<ISchoolProfileDbo> | undefined> {
    // The school profile is a single document keyed by the space id.
    return this.watchDoc<ISchoolProfileDbo>(space.id, 'profile', space.id);
  }

  // --- Classes ----------------------------------------------------------------

  public watchClasses(
    space: ISpaceContext,
  ): Observable<IWithID<ISchoolClassDbo>[]> {
    return this.watchList<ISchoolClassDbo>(space.id, 'classes');
  }

  public watchClass(
    space: ISpaceContext,
    classID: string,
  ): Observable<IWithID<ISchoolClassDbo> | undefined> {
    return this.watchDoc<ISchoolClassDbo>(space.id, 'classes', classID);
  }

  public createClass(
    request: ICreateClassRequest,
  ): Observable<ISchoolClassContext> {
    // The backend answers `{ id, dbo }`. The contract's context also carries
    // the space ref and the brief, which the response does not, so map it.
    return this.sneatApiService
      .post<{ id: string; dbo: ISchoolClassDbo }>(
        `${schoolusExtPath}/create_class`,
        request,
      )
      .pipe(
        map((r): ISchoolClassContext => ({
          id: r.id,
          space: { id: request.spaceID },
          brief: r.dbo,
          dbo: r.dbo,
        })),
      );
  }

  // --- Enrolment --------------------------------------------------------------

  public watchEnrolments(
    space: ISpaceContext,
    classID?: string,
  ): Observable<IWithID<IEnrolmentDbo>[]> {
    return this.watchList<IEnrolmentDbo>(
      space.id,
      'enrolments',
      classID ? { field: 'classID', value: classID } : undefined,
    );
  }

  public enrolStudent(
    request: IEnrolStudentRequest,
  ): Observable<IRecord<IEnrolmentDbo>> {
    return this.sneatApiService.post<IRecord<IEnrolmentDbo>>(
      `${schoolusExtPath}/enrol_student`,
      request,
    );
  }

  // --- Attendance -------------------------------------------------------------

  public watchAttendanceForLesson(
    space: ISpaceContext,
    lessonID: string,
  ): Observable<IWithID<IAttendanceRecordDbo>[]> {
    return this.watchList<IAttendanceRecordDbo>(space.id, 'attendance', {
      field: 'lessonID',
      value: lessonID,
    });
  }

  public watchAttendanceForEnrolment(
    space: ISpaceContext,
    enrolmentID: string,
  ): Observable<IWithID<IAttendanceRecordDbo>[]> {
    return this.watchList<IAttendanceRecordDbo>(space.id, 'attendance', {
      field: 'enrolmentID',
      value: enrolmentID,
    });
  }

  public markAttendance(
    request: IMarkAttendanceRequest,
  ): Observable<IRecord<IAttendanceRecordDbo>> {
    return this.sneatApiService.post<IRecord<IAttendanceRecordDbo>>(
      `${schoolusExtPath}/mark_attendance`,
      request,
    );
  }

  public recordGrade(
    request: IRecordGradeRequest,
  ): Observable<IRecord<IGradeDbo>> {
    return this.sneatApiService.post<IRecord<IGradeDbo>>(
      `${schoolusExtPath}/record_grade`,
      request,
    );
  }
}
