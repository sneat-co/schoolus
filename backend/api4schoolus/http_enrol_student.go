package api4schoolus

import (
	"net/http"

	"github.com/sneat-co/schoolus/backend/facade4schoolus"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
)

// httpPostEnrolStudent enrols a student contact into a class.
func httpPostEnrolStudent(w http.ResponseWriter, r *http.Request) {
	var request facade4schoolus.EnrolStudentRequest
	ctx, err := verifyAuthenticatedRequestAndDecodeBody(w, r, verify.DefaultJsonWithAuthRequired, &request)
	if err != nil {
		return
	}
	var response facade4schoolus.EnrolStudentResponse
	if response, err = facade4schoolus.EnrolStudent(ctx, request); err != nil {
		apicore.ReturnError(ctx, w, r, err)
		return
	}
	apicore.ReturnJSON(ctx, w, r, http.StatusCreated, err, &response)
}
