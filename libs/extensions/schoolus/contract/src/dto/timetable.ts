// ILesson is a scheduled teaching session. The scheduling itself lives in a
// calendarius calendar event, referenced here by calendarEventID.
export interface ILesson {
  readonly id: string;
  calendarEventID: string;
  classID: string;
  teacherContactIDs: string[];
  classroomID?: string;
  topic?: string;
}

export type DayOfWeek = 'mo' | 'tu' | 'we' | 'th' | 'fr' | 'sa' | 'su';

// ITimetableEntry is a projection of a class's recurring schedule for display.
export interface ITimetableEntry {
  readonly dayOfWeek: DayOfWeek;
  readonly startTime: string; // HH:mm
  readonly endTime: string; // HH:mm
  classID: string;
  lessonID?: string;
  classroomID?: string;
}
