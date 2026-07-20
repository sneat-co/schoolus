package dbo4schoolus

import (
	"strings"

	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/strongoapp/with"
	"github.com/strongo/validation"
)

// GradeDbo records a graded result of an enrolment against an assessment. Value
// is string-or-number (any) to match the frontend IGradeDbo `value`.
type GradeDbo struct {
	dbmodels.WithSpaceIDs
	with.CreatedFields
	AssessmentID      string `json:"assessmentID" firestore:"assessmentID"`
	EnrolmentID       string `json:"enrolmentID" firestore:"enrolmentID"`
	Value             any    `json:"value" firestore:"value"`
	Scale             string `json:"scale,omitempty" firestore:"scale,omitempty"`
	GradedByContactID string `json:"gradedByContactID" firestore:"gradedByContactID"`
	Ts                int64  `json:"ts" firestore:"ts"`
}

// Validate returns error if not valid.
func (v *GradeDbo) Validate() error {
	if strings.TrimSpace(v.AssessmentID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("assessmentID")
	}
	if strings.TrimSpace(v.EnrolmentID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("enrolmentID")
	}
	if v.Value == nil {
		return validation.NewErrRecordIsMissingRequiredField("value")
	}
	if err := v.WithSpaceIDs.Validate(); err != nil {
		return err
	}
	if err := v.CreatedFields.Validate(); err != nil {
		return err
	}
	return nil
}
