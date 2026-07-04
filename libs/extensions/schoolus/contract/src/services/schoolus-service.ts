import { InjectionToken } from '@angular/core';
import { IRecord } from '@sneat/data';
import { ISpaceContext } from '@sneat/space-models';
import { Observable } from 'rxjs';
import { ISchoolClassContext } from '../contexts';
import {
  IAttendanceRecordDbo,
  IEnrolmentDbo,
  IGradeDbo,
  ITimetableEntry,
} from '../dto';
import {
  ICreateClassRequest,
  IEnrolStudentRequest,
  IMarkAttendanceRequest,
  IRecordGradeRequest,
} from './interfaces';

// ISchoolusService is the runtime-light contract the schoolus pages and
// components depend on. The concrete implementation lives in the internal lib
// and is provided via the SCHOOLUS_SERVICE token below.
export interface ISchoolusService {
  createClass(request: ICreateClassRequest): Observable<ISchoolClassContext>;
  enrolStudent(
    request: IEnrolStudentRequest,
  ): Observable<IRecord<IEnrolmentDbo>>;
  markAttendance(
    request: IMarkAttendanceRequest,
  ): Observable<IRecord<IAttendanceRecordDbo>>;
  getTimetable(
    space: ISpaceContext,
    classID: string,
  ): Observable<ITimetableEntry[]>;
  recordGrade(request: IRecordGradeRequest): Observable<IRecord<IGradeDbo>>;
}

export const SCHOOLUS_SERVICE = new InjectionToken<ISchoolusService>(
  'SchoolusService',
);
