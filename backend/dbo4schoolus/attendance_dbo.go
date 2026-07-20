package dbo4schoolus

import (
	"strings"

	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/strongoapp/with"
	"github.com/strongo/validation"
)

const (
	AttendancePresent = "present"
	AttendanceAbsent  = "absent"
	AttendanceLate    = "late"
	AttendanceExcused = "excused"
)

// AttendanceDbo records the attendance of an enrolment at a lesson. Field names
// match the frontend IAttendanceRecordDbo.
type AttendanceDbo struct {
	dbmodels.WithSpaceIDs
	with.CreatedFields
	LessonID          string `json:"lessonID" firestore:"lessonID"`
	EnrolmentID       string `json:"enrolmentID" firestore:"enrolmentID"`
	Status            string `json:"status" firestore:"status"`
	MarkedByContactID string `json:"markedByContactID" firestore:"markedByContactID"`
	Ts                int64  `json:"ts" firestore:"ts"`
	Note              string `json:"note,omitempty" firestore:"note,omitempty"`
}

// Validate returns error if not valid.
func (v *AttendanceDbo) Validate() error {
	if strings.TrimSpace(v.LessonID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("lessonID")
	}
	if strings.TrimSpace(v.EnrolmentID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("enrolmentID")
	}
	switch v.Status {
	case AttendancePresent, AttendanceAbsent, AttendanceLate, AttendanceExcused:
	case "":
		return validation.NewErrRecordIsMissingRequiredField("status")
	default:
		return validation.NewErrBadRecordFieldValue("status", "unexpected value: "+v.Status)
	}
	if err := v.WithSpaceIDs.Validate(); err != nil {
		return err
	}
	if err := v.CreatedFields.Validate(); err != nil {
		return err
	}
	return nil
}
