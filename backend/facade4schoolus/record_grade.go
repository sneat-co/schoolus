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

// RecordGradeRequest is the body of POST /v0/schoolus/record_grade.
type RecordGradeRequest struct {
	dto4spaceus.SpaceRequest
	AssessmentID      string `json:"assessmentID"`
	EnrolmentID       string `json:"enrolmentID"`
	Value             any    `json:"value"`
	Scale             string `json:"scale,omitempty"`
	GradedByContactID string `json:"gradedByContactID,omitempty"`
}

// Validate returns error if not valid.
func (v RecordGradeRequest) Validate() error {
	if err := v.SpaceRequest.Validate(); err != nil {
		return err
	}
	if strings.TrimSpace(v.AssessmentID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("assessmentID")
	}
	if strings.TrimSpace(v.EnrolmentID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("enrolmentID")
	}
	if v.Value == nil {
		return validation.NewErrRecordIsMissingRequiredField("value")
	}
	return nil
}

// RecordGradeResponse returns the created grade id and record.
type RecordGradeResponse struct {
	ID  string                 `json:"id"`
	Dbo *dbo4schoolus.GradeDbo `json:"dbo"`
}

// RecordGrade creates a grade referencing an assessment and an enrolment.
func RecordGrade(ctx facade.ContextWithUser, request RecordGradeRequest) (response RecordGradeResponse, err error) {
	if err = request.Validate(); err != nil {
		return
	}
	gradedBy := request.GradedByContactID
	if gradedBy == "" {
		gradedBy = string(ctx.User().GetUserID())
	}
	err = dal4schoolus.RunSchoolusSpaceWorker(ctx, request.SpaceRequest,
		func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, _ *dal4schoolus.SchoolusSpaceWorkerParams) error {
			dbo := &dbo4schoolus.GradeDbo{
				WithSpaceIDs:      dbmodels.WithSingleSpaceID(request.SpaceID),
				AssessmentID:      request.AssessmentID,
				EnrolmentID:       request.EnrolmentID,
				Value:             request.Value,
				Scale:             request.Scale,
				GradedByContactID: gradedBy,
				Ts:                time.Now().UnixMilli(),
			}
			dbo.SetCreatedAt(time.Now())
			dbo.SetCreatedBy(string(ctx.User().GetUserID()))
			if err := dbo.Validate(); err != nil {
				return fmt.Errorf("grade record is not valid: %w", err)
			}
			entry, err := dal4schoolus.NewGeneratedGradeEntry(ctx, tx, request.SpaceID, dbo)
			if err != nil {
				return fmt.Errorf("failed to generate grade id: %w", err)
			}
			if err := tx.Insert(ctx, entry.Record); err != nil {
				return fmt.Errorf("failed to insert grade record: %w", err)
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
