package facade4schoolus

import (
	"fmt"
	"strings"
	"time"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record/update"
	"github.com/sneat-co/schoolus/backend/dal4schoolus"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/validation"
)

// CreateClassRequest is the body of POST /v0/schoolus/create_class.
type CreateClassRequest struct {
	dto4spaceus.SpaceRequest
	Title             string   `json:"title"`
	SubjectID         string   `json:"subjectID,omitempty"`
	CourseID          string   `json:"courseID,omitempty"`
	AcademicYearID    string   `json:"academicYearID"`
	TermID            string   `json:"termID,omitempty"`
	TeacherContactIDs []string `json:"teacherContactIDs,omitempty"`
	ClassroomID       string   `json:"classroomID,omitempty"`
	Homeroom          bool     `json:"homeroom,omitempty"`
}

// Validate returns error if not valid.
func (v CreateClassRequest) Validate() error {
	if err := v.SpaceRequest.Validate(); err != nil {
		return err
	}
	if strings.TrimSpace(v.Title) == "" {
		return validation.NewErrRecordIsMissingRequiredField("title")
	}
	if strings.TrimSpace(v.AcademicYearID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("academicYearID")
	}
	return nil
}

// CreateClassResponse returns the created class id and record.
type CreateClassResponse struct {
	ID  string                 `json:"id"`
	Dbo *dbo4schoolus.ClassDbo `json:"dbo"`
}

// CreateClass creates a school class under /spaces/{id}/ext/schoolus/classes and
// records its brief in the schoolus space-module aggregate document.
func CreateClass(ctx facade.ContextWithUser, request CreateClassRequest) (response CreateClassResponse, err error) {
	if err = request.Validate(); err != nil {
		return
	}
	err = dal4schoolus.RunSchoolusSpaceWorker(ctx, request.SpaceRequest,
		func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4schoolus.SchoolusSpaceWorkerParams) error {
			return createClassTx(ctx, request, tx, params, &response)
		})
	if err != nil {
		err = fmt.Errorf("failed in RunSchoolusSpaceWorker(): %w", err)
	}
	return
}

func createClassTx(
	ctx facade.ContextWithUser,
	request CreateClassRequest,
	tx dal.ReadwriteTransaction,
	params *dal4schoolus.SchoolusSpaceWorkerParams,
	response *CreateClassResponse,
) (err error) {
	if err = params.GetRecords(ctx, tx); err != nil {
		return err
	}
	teacherIDs := request.TeacherContactIDs
	if teacherIDs == nil {
		teacherIDs = []string{}
	}
	dbo := &dbo4schoolus.ClassDbo{
		WithSpaceIDs:      dbmodels.WithSingleSpaceID(request.SpaceID),
		Title:             strings.TrimSpace(request.Title),
		SubjectID:         request.SubjectID,
		CourseID:          request.CourseID,
		AcademicYearID:    request.AcademicYearID,
		TermID:            request.TermID,
		TeacherContactIDs: teacherIDs,
		ClassroomID:       request.ClassroomID,
		Homeroom:          request.Homeroom,
		Status:            dbo4schoolus.ClassStatusActive,
	}
	dbo.SetCreatedAt(time.Now())
	dbo.SetCreatedBy(string(ctx.User().GetUserID()))
	if err = dbo.Validate(); err != nil {
		return fmt.Errorf("new class is not valid: %w", err)
	}
	entry, err := dal4schoolus.NewGeneratedClassEntry(ctx, tx, request.SpaceID, dbo)
	if err != nil {
		return fmt.Errorf("failed to generate class id: %w", err)
	}
	if err = tx.Insert(ctx, entry.Record); err != nil {
		return fmt.Errorf("failed to insert class record: %w", err)
	}
	id := entry.Record.Key().ID.(string)

	brief := &dbo4schoolus.ClassBrief{
		Title:          dbo.Title,
		SubjectID:      dbo.SubjectID,
		AcademicYearID: dbo.AcademicYearID,
		Status:         dbo.Status,
	}
	if params.SpaceModuleEntry.Data.Classes == nil {
		params.SpaceModuleEntry.Data.Classes = make(map[string]*dbo4schoolus.ClassBrief, 1)
	}
	params.SpaceModuleEntry.Data.Classes[id] = brief
	params.SpaceModuleEntry.Record.MarkAsChanged()
	if params.SpaceModuleEntry.Record.Exists() {
		params.SpaceModuleUpdates = append(params.SpaceModuleUpdates, update.ByFieldPath([]string{"classes", id}, brief))
	} else if err = tx.Insert(ctx, params.SpaceModuleEntry.Record); err != nil {
		return fmt.Errorf("failed to insert schoolus space-module record: %w", err)
	}

	response.ID = id
	response.Dbo = dbo
	return nil
}
