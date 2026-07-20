package dal4schoolus

import (
	"fmt"

	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/schoolus/backend/const4schoolus"
	"github.com/sneat-co/schoolus/backend/dbo4schoolus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/facade"
)

// SchoolusSpaceWorkerParams carries the loaded space + schoolus module aggregate
// doc to a worker running inside a read-write transaction.
type SchoolusSpaceWorkerParams = dal4spaceus.ModuleSpaceWorkerParams[*dbo4schoolus.SchoolusSpaceDbo]

// seam var for testing
var runModuleSpaceWorkerWithUserCtx = dal4spaceus.RunModuleSpaceWorkerWithUserCtx[*dbo4schoolus.SchoolusSpaceDbo]

// SchoolusModuleWorker is a unit of work run inside the schoolus space transaction.
type SchoolusModuleWorker = func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *SchoolusSpaceWorkerParams) (err error)

// RunSchoolusSpaceWorker verifies the caller is a member of the target space and
// runs the worker inside a read-write transaction. Membership enforcement and the
// transaction are owned by dal4spaceus.RunModuleSpaceWorkerWithUserCtx.
func RunSchoolusSpaceWorker(
	ctx facade.ContextWithUser,
	request dto4spaceus.SpaceRequest,
	worker SchoolusModuleWorker,
) (err error) {
	if err = runModuleSpaceWorkerWithUserCtx(ctx, request.SpaceID, const4schoolus.ExtensionID, new(dbo4schoolus.SchoolusSpaceDbo), worker); err != nil {
		return fmt.Errorf("failed in RunModuleSpaceWorkerWithUserCtx(): %w", err)
	}
	return nil
}
