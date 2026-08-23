package const4schoolus

import (
	"testing"

	"github.com/sneat-co/sneat-go-core/coretypes"
)

func TestExtensionID(t *testing.T) {
	if ExtensionID != "schoolus" {
		t.Errorf("ExtensionID = %q, want %q", ExtensionID, "schoolus")
	}
}

// TestSpaceRegistrationProfile guards the two things registering a school
// depends on: that a school is a `company` Space (staff are members, students
// and parents are customers), and that the profile is valid — an invalid one
// panics when the host registers the extension, which is a startup failure.
func TestSpaceRegistrationProfile(t *testing.T) {
	if got := SpaceRegistrationProfile.SpaceType; got != coretypes.SpaceTypeCompany {
		t.Errorf("SpaceType = %q, want %q", got, coretypes.SpaceTypeCompany)
	}
	if got := SpaceRegistrationProfile.SlugNamespace; got != SlugNamespace {
		t.Errorf("SlugNamespace = %q, want %q", got, SlugNamespace)
	}
	if err := SpaceRegistrationProfile.Validate(); err != nil {
		t.Errorf("SpaceRegistrationProfile.Validate() = %v, want nil", err)
	}
}
