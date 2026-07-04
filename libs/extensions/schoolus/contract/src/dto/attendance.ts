import { IWithCreated, IWithSpaceIDs } from '@sneat/dto';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

// IAttendanceRecordDbo records the attendance of an enrolment at a lesson.
export interface IAttendanceRecordDbo extends IWithSpaceIDs, IWithCreated {
  readonly lessonID: string;
  readonly enrolmentID: string;
  status: AttendanceStatus;
  markedByContactID: string;
  readonly ts: number; // epoch milliseconds when marked
  note?: string;
}
