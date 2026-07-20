package api4schoolus

import (
	"net/http"

	"github.com/sneat-co/schoolus/backend/facade4schoolus"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
)

// httpPostRecordGrade records a grade for an enrolment against an assessment.
func httpPostRecordGrade(w http.ResponseWriter, r *http.Request) {
	var request facade4schoolus.RecordGradeRequest
	ctx, err := verifyAuthenticatedRequestAndDecodeBody(w, r, verify.DefaultJsonWithAuthRequired, &request)
	if err != nil {
		return
	}
	var response facade4schoolus.RecordGradeResponse
	if response, err = facade4schoolus.RecordGrade(ctx, request); err != nil {
		apicore.ReturnError(ctx, w, r, err)
		return
	}
	apicore.ReturnJSON(ctx, w, r, http.StatusCreated, err, &response)
}
