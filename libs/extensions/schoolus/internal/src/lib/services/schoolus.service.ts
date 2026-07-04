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
  setDoc,
  where,
} from '@angular/fire/firestore';
import { SneatUserService } from '@sneat/auth-core';
import { IRecord } from '@sneat/data';
import { ISpaceContext } from '@sneat/space-models';
import { Observable, from, map } from 'rxjs';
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
// contract. For the MVP it reads AND writes the schoolus graph DIRECTLY in
// Firestore under `/spaces/{spaceID}/ext/schoolus/{collection}` (there is no
// schoolus Go backend yet). Reads use the modular `collectionData`/`docData`
// helpers; writes use `setDoc` with an auto-generated document id. The contract
// is the stable seam: when a Go backend lands, the command methods can be
// repointed to the HTTP API without touching any page. It is bound to the
// SCHOOLUS_SERVICE token by provideSchoolusInternal().
@Injectable()
export class SchoolusService implements ISchoolusService {
  private readonly fs = inject(Firestore);
  private readonly userService = inject(SneatUserService);

  // Typed collection ref for WRITES (setDoc wants a DBO-typed ref).
  private col<T>(spaceID: string, name: string): CollectionReference<T> {
    return collection(
      this.fs,
      'spaces',
      spaceID,
      'ext',
      schoolusExtPath,
      name,
    ) as CollectionReference<T>;
  }

  // Untyped (DocumentData) collection ref for READS, so `idField: 'id'` — which
  // must be a key of the ref's data type — type-checks against DocumentData's
  // string index signature (DBOs carry no `id` field of their own).
  private readCol(spaceID: string, name: string): CollectionReference<DocumentData> {
    return collection(this.fs, 'spaces', spaceID, 'ext', schoolusExtPath, name);
  }

  private readDoc(
    spaceID: string,
    name: string,
    id: string,
  ): DocumentReference<DocumentData> {
    return doc(this.readCol(spaceID, name), id);
  }

  private now(): { seconds: number; nanoseconds: number } {
    return { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
  }

  private uid(): string {
    return this.userService.currentUserID || '';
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

  // --- School profile ---------------------------------------------------------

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
    const ref = doc(this.col<ISchoolClassDbo>(request.spaceID, 'classes'));
    const dbo: ISchoolClassDbo = {
      title: request.title,
      academicYearID: request.academicYearID,
      termID: request.termID,
      subjectID: request.subjectID,
      courseID: request.courseID,
      teacherContactIDs: request.teacherContactIDs ?? [],
      classroomID: request.classroomID,
      homeroom: request.homeroom,
      status: 'active',
      spaceIDs: [request.spaceID],
      createdAt: this.now(),
      createdBy: this.uid(),
    };
    return from(setDoc(ref, dbo)).pipe(
      map(
        (): ISchoolClassContext => ({
          id: ref.id,
          space: { id: request.spaceID },
          brief: dbo,
          dbo,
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
    const ref = doc(this.col<IEnrolmentDbo>(request.spaceID, 'enrolments'));
    const dbo: IEnrolmentDbo = {
      studentContactID: request.studentContactID,
      classID: request.classID,
      academicYearID: request.academicYearID,
      termID: request.termID,
      status: 'active',
      role: 'student',
      enrolledDate: new Date().toISOString().slice(0, 10),
      spaceIDs: [request.spaceID],
      createdAt: this.now(),
      createdBy: this.uid(),
    };
    return from(setDoc(ref, dbo)).pipe(map(() => ({ id: ref.id, dbo })));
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
    // One record per (lesson, enrolment): a deterministic id makes re-marking an
    // idempotent overwrite instead of piling up duplicate rows.
    const id = `${request.lessonID}__${request.enrolmentID}`;
    const ref = doc(
      this.col<IAttendanceRecordDbo>(request.spaceID, 'attendance'),
      id,
    );
    const dbo: IAttendanceRecordDbo = {
      lessonID: request.lessonID,
      enrolmentID: request.enrolmentID,
      status: request.status,
      markedByContactID: request.markedByContactID,
      ts: Date.now(),
      note: request.note,
      spaceIDs: [request.spaceID],
      createdAt: this.now(),
      createdBy: this.uid(),
    };
    return from(setDoc(ref, dbo)).pipe(map(() => ({ id, dbo })));
  }

  // --- Timetable & grades -----------------------------------------------------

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
    const ref = doc(this.col<IGradeDbo>(request.spaceID, 'grades'));
    const dbo: IGradeDbo = {
      assessmentID: request.assessmentID,
      enrolmentID: request.enrolmentID,
      value: request.value,
      scale: request.scale,
      gradedByContactID: request.gradedByContactID,
      ts: Date.now(),
      spaceIDs: [request.spaceID],
      createdAt: this.now(),
      createdBy: this.uid(),
    };
    return from(setDoc(ref, dbo)).pipe(map(() => ({ id: ref.id, dbo })));
  }
}
