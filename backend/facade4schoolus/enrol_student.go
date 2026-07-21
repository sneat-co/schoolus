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

// EnrolStudentRequest is the body of POST /v0/schoolus/enrol_student.
type EnrolStudentRequest struct {
	dto4spaceus.SpaceRequest
	StudentContactID string `json:"studentContactID"`
	ClassID          string `json:"classID"`
	AcademicYearID   string `json:"academicYearID"`
	TermID           string `json:"termID,omitempty"`
}

// Validate returns error if not valid.
func (v EnrolStudentRequest) Validate() error {
	if err := v.SpaceRequest.Validate(); err != nil {
		return err
	}
	if strings.TrimSpace(v.StudentContactID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("studentContactID")
	}
	if strings.TrimSpace(v.ClassID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("classID")
	}
	if strings.TrimSpace(v.AcademicYearID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("academicYearID")
	}
	return nil
}

// EnrolStudentResponse returns the created enrolment id and record.
type EnrolStudentResponse struct {
	ID  string                     `json:"id"`
	Dbo *dbo4schoolus.EnrolmentDbo `json:"dbo"`
}

// EnrolStudent creates an enrolment overlay referencing a student contact id.
func EnrolStudent(ctx facade.ContextWithUser, request EnrolStudentRequest) (response EnrolStudentResponse, err error) {
	if err = request.Validate(); err != nil {
		return
	}
	err = dal4schoolus.RunSchoolusSpaceWorker(ctx, request.SpaceRequest,
		func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, _ *dal4schoolus.SchoolusSpaceWorkerParams) error {
			dbo := &dbo4schoolus.EnrolmentDbo{
				WithSpaceIDs:     dbmodels.WithSingleSpaceID(request.SpaceID),
				StudentContactID: request.StudentContactID,
				ClassID:          request.ClassID,
				AcademicYearID:   request.AcademicYearID,
				TermID:           request.TermID,
				Status:           dbo4schoolus.EnrolmentStatusActive,
				Role:             "student",
				EnrolledDate:     time.Now().Format("2006-01-02"),
			}
			dbo.SetCreatedAt(time.Now())
			dbo.SetCreatedBy(string(ctx.User().GetUserID()))
			if err := dbo.Validate(); err != nil {
				return fmt.Errorf("new enrolment is not valid: %w", err)
			}
			entry, err := dal4schoolus.NewGeneratedEnrolmentEntry(ctx, tx, request.SpaceID, dbo)
			if err != nil {
				return fmt.Errorf("failed to generate enrolment id: %w", err)
			}
			if err := tx.Insert(ctx, entry.Record); err != nil {
				return fmt.Errorf("failed to insert enrolment record: %w", err)
			}
			response.ID = entry.Record.Key().ID.(string)
			response.Dbo = dbo
			return nil
		})
	if err != nil {
		err = fmt.Errorf("failed in RunSchoolusSpaceWorker(): %w", err)
	}
	return
}
