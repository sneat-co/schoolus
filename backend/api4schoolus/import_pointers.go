package api4schoolus

import (
	"github.com/sneat-co/schoolus/backend/facade4schoolus"
	"github.com/sneat-co/sneat-go-core/apicore"
)

var (
	verifyAuthenticatedRequestAndDecodeBody = apicore.VerifyAuthenticatedRequestAndDecodeBody
	createClass                             = facade4schoolus.CreateClass
	enrolStudent                            = facade4schoolus.EnrolStudent
	markAttendance                          = facade4schoolus.MarkAttendance
	recordGrade                             = facade4schoolus.RecordGrade
)
