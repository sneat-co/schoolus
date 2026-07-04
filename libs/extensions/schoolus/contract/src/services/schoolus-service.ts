import { InjectionToken } from '@angular/core';
import { IRecord } from '@sneat/data';
import { ISpaceContext } from '@sneat/space-models';
import { Observable } from 'rxjs';
import { ISchoolClassContext } from '../contexts';
import {
  IAttendanceRecordDbo,
  IEnrolmentDbo,
  IGradeDbo,
  ISchoolClassDbo,
  ISchoolProfileDbo,
  ITimetableEntry,
} from '../dto';
import { IWithID } from '../types';
import {
  ICreateClassRequest,
  IEnrolStudentRequest,
  IMarkAttendanceRequest,
  IRecordGradeRequest,
} from './interfaces';

// ISchoolusService is the runtime-light contract the schoolus pages and
// components depend on. It is intentionally split into read (watch*) and command
// (create/enrol/mark/record) halves so the implementation can be REPOINTED — the
// MVP impl reads AND writes Firestore directly under `/spaces/{id}/ext/schoolus/…`;
// when a schoolus Go backend lands, only the command methods move behind the HTTP
// API while this contract and every consumer stay unchanged.
export interface ISchoolusService {
  // --- School profile ---------------------------------------------------------
  watchSchoolProfile(
    space: ISpaceContext,
  ): Observable<IWithID<ISchoolProfileDbo> | undefined>;

  // --- Classes ----------------------------------------------------------------
  watchClasses(space: ISpaceContext): Observable<IWithID<ISchoolClassDbo>[]>;
  watchClass(
    space: ISpaceContext,
    classID: string,
  ): Observable<IWithID<ISchoolClassDbo> | undefined>;
  createClass(request: ICreateClassRequest): Observable<ISchoolClassContext>;

  // --- Enrolment --------------------------------------------------------------
  // classID omitted → every enrolment in the space (used for space-wide counts).
  watchEnrolments(
    space: ISpaceContext,
    classID?: string,
  ): Observable<IWithID<IEnrolmentDbo>[]>;
  enrolStudent(
    request: IEnrolStudentRequest,
  ): Observable<IRecord<IEnrolmentDbo>>;

  // --- Attendance -------------------------------------------------------------
  watchAttendanceForLesson(
    space: ISpaceContext,
    lessonID: string,
  ): Observable<IWithID<IAttendanceRecordDbo>[]>;
  watchAttendanceForEnrolment(
    space: ISpaceContext,
    enrolmentID: string,
  ): Observable<IWithID<IAttendanceRecordDbo>[]>;
  markAttendance(
    request: IMarkAttendanceRequest,
  ): Observable<IRecord<IAttendanceRecordDbo>>;

  // --- Timetable & grades -----------------------------------------------------
  getTimetable(
    space: ISpaceContext,
    classID: string,
  ): Observable<ITimetableEntry[]>;
  recordGrade(request: IRecordGradeRequest): Observable<IRecord<IGradeDbo>>;
}

export const SCHOOLUS_SERVICE = new InjectionToken<ISchoolusService>(
  'SchoolusService',
);
