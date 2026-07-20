package facade4schoolus

import (
	"fmt"
	"strings"
	"time"

	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/schoolus/backend/dal4schoolus"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/validation"
)

// MarkAttendanceRequest is the body of POST /v0/schoolus/mark_attendance.
type MarkAttendanceRequest struct {
	dto4spaceus.SpaceRequest
	LessonID          string `json:"lessonID"`
	EnrolmentID       string `json:"enrolmentID"`
	Status            string `json:"status"`
	MarkedByContactID string `json:"markedByContactID,omitempty"`
	Note              string `json:"note,omitempty"`
}

// Validate returns error if not valid.
func (v MarkAttendanceRequest) Validate() error {
	if err := v.SpaceRequest.Validate(); err != nil {
		return err
	}
	if strings.TrimSpace(v.LessonID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("lessonID")
	}
	if strings.TrimSpace(v.EnrolmentID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("enrolmentID")
	}
	switch v.Status {
	case dbo4schoolus.AttendancePresent, dbo4schoolus.AttendanceAbsent, dbo4schoolus.AttendanceLate, dbo4schoolus.AttendanceExcused:
	case "":
		return validation.NewErrRecordIsMissingRequiredField("status")
	default:
		return validation.NewErrBadRecordFieldValue("status", "unexpected value: "+v.Status)
	}
	return nil
}

// MarkAttendanceResponse returns the attendance record id and record.
type MarkAttendanceResponse struct {
	ID  string                      `json:"id"`
	Dbo *dbo4schoolus.AttendanceDbo `json:"dbo"`
}

// MarkAttendance upserts one attendance record per (lesson, enrolment) using a
// deterministic id, so re-marking overwrites rather than duplicating.
func MarkAttendance(ctx facade.ContextWithUser, request MarkAttendanceRequest) (response MarkAttendanceResponse, err error) {
	if err = request.Validate(); err != nil {
		return
	}
	id := request.LessonID + "__" + request.EnrolmentID
	markedBy := request.MarkedByContactID
	if markedBy == "" {
		markedBy = string(ctx.User().GetUserID())
	}
	err = dal4schoolus.RunSchoolusSpaceWorker(ctx, request.SpaceRequest,
		func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, _ *dal4schoolus.SchoolusSpaceWorkerParams) error {
			dbo := &dbo4schoolus.AttendanceDbo{
				WithSpaceIDs:      dbmodels.WithSingleSpaceID(request.SpaceID),
				LessonID:          request.LessonID,
				EnrolmentID:       request.EnrolmentID,
				Status:            request.Status,
				MarkedByContactID: markedBy,
				Ts:                time.Now().UnixMilli(),
				Note:              request.Note,
			}
			dbo.SetCreatedAt(time.Now())
			dbo.SetCreatedBy(string(ctx.User().GetUserID()))
			if err := dbo.Validate(); err != nil {
				return fmt.Errorf("attendance record is not valid: %w", err)
			}
			entry := dal4schoolus.NewAttendanceEntry(request.SpaceID, id, dbo)
			if err := tx.Set(ctx, entry.Record); err != nil {
				return fmt.Errorf("failed to set attendance record: %w", err)
			}
			response.ID = id
			response.Dbo = dbo
			return nil
		})
	if err != nil {
		err = fmt.Errorf("failed in RunSchoolusSpaceWorker(): %w", err)
	}
	return
}
