package dbo4schoolus

import (
	"strings"

	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/strongoapp/with"
	"github.com/strongo/validation"
)

const (
	EnrolmentStatusActive    = "active"
	EnrolmentStatusWithdrawn = "withdrawn"
	EnrolmentStatusGraduated = "graduated"
)

// EnrolmentDbo is the join record linking a student (referenced by contact ID)
// to a class within an academic year/term. It carries NO person data — names and
// contact details live in contactus. Field names match the frontend IEnrolmentDbo.
type EnrolmentDbo struct {
	dbmodels.WithSpaceIDs
	with.CreatedFields
	StudentContactID string `json:"studentContactID" firestore:"studentContactID"`
	ClassID          string `json:"classID" firestore:"classID"`
	AcademicYearID   string `json:"academicYearID" firestore:"academicYearID"`
	TermID           string `json:"termID,omitempty" firestore:"termID,omitempty"`
	Status           string `json:"status" firestore:"status"`
	Role             string `json:"role" firestore:"role"`
	EnrolledDate     string `json:"enrolledDate,omitempty" firestore:"enrolledDate,omitempty"`
}

// Validate returns error if not valid.
func (v *EnrolmentDbo) Validate() error {
	if strings.TrimSpace(v.StudentContactID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("studentContactID")
	}
	if strings.TrimSpace(v.ClassID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("classID")
	}
	if strings.TrimSpace(v.AcademicYearID) == "" {
		return validation.NewErrRecordIsMissingRequiredField("academicYearID")
	}
	switch v.Status {
	case EnrolmentStatusActive, EnrolmentStatusWithdrawn, EnrolmentStatusGraduated:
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
