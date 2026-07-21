package api4schoolus

import (
	"net/http"

	"github.com/sneat-co/schoolus/backend/facade4schoolus"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
)

// httpPostMarkAttendance marks a student's attendance at a lesson.
func httpPostMarkAttendance(w http.ResponseWriter, r *http.Request) {
	var request facade4schoolus.MarkAttendanceRequest
	ctx, err := verifyAuthenticatedRequestAndDecodeBody(w, r, verify.DefaultJsonWithAuthRequired, &request)
	if err != nil {
		return
	}
	var response facade4schoolus.MarkAttendanceResponse
	if response, err = facade4schoolus.MarkAttendance(ctx, request); err != nil {
		apicore.ReturnError(ctx, w, r, err)
		return
	}
	apicore.ReturnJSON(ctx, w, r, http.StatusOK, err, &response)
}
