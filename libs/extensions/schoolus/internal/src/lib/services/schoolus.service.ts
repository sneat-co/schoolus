import { Injectable, inject } from '@angular/core';
import {
  CollectionReference,
  DocumentData,
  DocumentReference,
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  query,
  where,
} from '@angular/fire/firestore';
import { SneatApiService } from '@sneat/api';
import { IRecord } from '@sneat/data';
import { ISpaceContext } from '@sneat/space-models';
import { Observable, map } from 'rxjs';
import {
  IAttendanceRecordDbo,
  ICreateClassRequest,
  IEnrolStudentRequest,
  IEnrolmentDbo,
  IGradeDbo,
  IMarkAttendanceRequest,
  IRecordGradeRequest,
  ISchoolClassContext,
  ISchoolClassDbo,
  ISchoolProfileDbo,
  ISchoolusService,
  ITimetableEntry,
  IWithID,
  schoolusExtPath,
} from '@sneat/extension-schoolus-contract';

// SchoolusService is the concrete implementation of the ISchoolusService
// contract, bound to the SCHOOLUS_SERVICE token by provideSchoolusInternal().
//
// READS go DIRECTLY to Firestore under `/spaces/{spaceID}/ext/schoolus/{collection}`
// via the modular `collectionData`/`docData` helpers — the ecosystem read model
// (space members have Firestore read access).
//
// WRITES go through the schoolus Go backend (`SneatApiService.post('schoolus/…')`),
// which owns all writes via the Admin SDK — Firestore security rules deny direct
// client writes to `/spaces/**`. Command and query halves share this one service
// so the contract stays the single seam for consumers.
@Injectable()
export class SchoolusService implements ISchoolusService {
  private readonly fs = inject(Firestore);
  private readonly api = inject(SneatApiService);

  // Untyped (DocumentData) collection ref for READS, so `idField: 'id'` — which
  // must be a key of the ref's data type — type-checks against DocumentData's
  // string index signature (DBOs carry no `id` field of their own).
  private readCol(
    spaceID: string,
    name: string,
  ): CollectionReference<DocumentData> {
    return collection(this.fs, 'spaces', spaceID, 'ext', schoolusExtPath, name);
  }

  private readDoc(
    spaceID: string,
    name: string,
    id: string,
  ): DocumentReference<DocumentData> {
    return doc(this.readCol(spaceID, name), id);
  }

  private watchList<T>(
    spaceID: string,
    name: string,
    filter?: { field: string; value: unknown },
  ): Observable<IWithID<T>[]> {
    const colRef = this.readCol(spaceID, name);
    const q = filter
      ? query(colRef, where(filter.field, '==', filter.value))
      : query(colRef);
    return collectionData(q, { idField: 'id' }) as Observable<IWithID<T>[]>;
  }

  // --- School profile (read) --------------------------------------------------

  public watchSchoolProfile(
    space: ISpaceContext,
  ): Observable<IWithID<ISchoolProfileDbo> | undefined> {
    // The school profile is a single document keyed by the space id.
    const ref = this.readDoc(space.id, 'profile', space.id);
    return docData(ref, { idField: 'id' }) as Observable<
      IWithID<ISchoolProfileDbo> | undefined
    >;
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
    const ref = this.readDoc(space.id, 'classes', classID);
    return docData(ref, { idField: 'id' }) as Observable<
      IWithID<ISchoolClassDbo> | undefined
    >;
  }

  public createClass(
    request: ICreateClassRequest,
  ): Observable<ISchoolClassContext> {
    return this.api
      .post<{ id: string; dbo: ISchoolClassDbo }>(
        `${schoolusExtPath}/create_class`,
        request,
      )
      .pipe(
        map(
          (r): ISchoolClassContext => ({
            id: r.id,
            space: { id: request.spaceID },
            brief: r.dbo,
            dbo: r.dbo,
          }),
        ),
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
    return this.api.post<IRecord<IEnrolmentDbo>>(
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
    return this.api.post<IRecord<IAttendanceRecordDbo>>(
      `${schoolusExtPath}/mark_attendance`,
      request,
    );
  }

  // --- Timetable (read) & grades ----------------------------------------------

  public getTimetable(
    space: ISpaceContext,
    classID: string,
  ): Observable<ITimetableEntry[]> {
    return this.watchList<ITimetableEntry>(space.id, 'timetable', {
      field: 'classID',
      value: classID,
    });
  }

  public recordGrade(
    request: IRecordGradeRequest,
  ): Observable<IRecord<IGradeDbo>> {
    return this.api.post<IRecord<IGradeDbo>>(
      `${schoolusExtPath}/record_grade`,
      request,
    );
  }
}
