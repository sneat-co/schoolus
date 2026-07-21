package api4schoolus

import (
	"net/http"

	"github.com/sneat-co/schoolus/backend/facade4schoolus"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
)

// httpPostCreateClass creates a new school class.
func httpPostCreateClass(w http.ResponseWriter, r *http.Request) {
	var request facade4schoolus.CreateClassRequest
	ctx, err := verifyAuthenticatedRequestAndDecodeBody(w, r, verify.DefaultJsonWithAuthRequired, &request)
	if err != nil {
		return
	}
	var response facade4schoolus.CreateClassResponse
	if response, err = facade4schoolus.CreateClass(ctx, request); err != nil {
		apicore.ReturnError(ctx, w, r, err)
		return
	}
	apicore.ReturnJSON(ctx, w, r, http.StatusCreated, err, &response)
}
