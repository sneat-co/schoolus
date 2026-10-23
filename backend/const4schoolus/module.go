package const4schoolus

import (
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/extension"
)

// ExtensionID is the stable identifier of the schoolus (School Portal) extension.
// Data lives under /spaces/{spaceID}/ext/schoolus/...
const ExtensionID = "schoolus"

// SlugNamespace is the slugs namespace School Portal claims public school URLs
// in, e.g. school-portal.app/s/st-marys-national-school.
const SlugNamespace = "schoolus:space"

// SpaceRegistrationProfile declares what registering a school means.
//
// A school registers as a `company` Space: its staff are members and its
// students and parents are customers. What makes the Space a school is this
// extension's id in SpaceDbo.Modules, not the Space type — so a community
// centre that also runs a school programme carries both markers on one Space
// rather than needing a type that is somehow both.
//
// Before this, schoolus had no registration of its own at all: it assumed a
// Space already existed, created through the generic Sneat "new space" button,
// and never recorded its own module marker on it. See sneat-specs decision 0006.
var SpaceRegistrationProfile = extension.SpaceRegistrationProfile{
	SpaceType:     coretypes.SpaceTypeCompany,
	SlugNamespace: SlugNamespace,
}
